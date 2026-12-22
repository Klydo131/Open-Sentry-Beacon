// Practising a piece: what is to be played, and how it went. Pure rules, no
// browser and no sound, so tests/practice.mjs plays whole pieces through them.
//
// Two ways to practise, as a teacher would sit beside you:
//
//   LEARN  waits. The next notes light up, and the music moves on only when
//          every one of them has been played. No clock.
//   PLAY   keeps time. The music does not wait, and each note is judged when
//          its moment has gone: right, missed, or not in the music.
//
// A note may come from the keys on the screen, a computer's keyboard, or the
// microphone. The microphone hears one note at a time and cannot tell a
// man's voice from the octave above, so a heard note counts in any octave and
// is never marked wrong: only a pressed key can be.

import type { Score } from '@/lib/music/musicxml';
import { Feel, type Timing } from '@/lib/music/timing';

export interface Target {
  /** When, in quarter notes. */
  at: number;
  length: number;
  midi: number;
}

/** Everything played at one moment. */
export interface Step {
  at: number;
  notes: Target[];
}

export interface Stretch { from: number; to: number }

/** The notes to play: of the parts chosen, inside the bars chosen, in time order. */
export function stepsOf(score: Score, parts: string[], stretch: Stretch | null = null): Step[] {
  const steps = new Map<number, Step>();
  for (const line of score.lines) {
    if (!parts.includes(line.id)) continue;
    for (const n of line.notes) {
      if (stretch && (n.start < stretch.from - 1e-6 || n.start >= stretch.to - 1e-6)) continue;
      const key = Math.round(n.start * 960);
      const step = steps.get(key) ?? { at: n.start, notes: [] };
      const same = step.notes.find((t) => t.midi === n.midi);
      // Two parts on one note are one key.
      if (same) same.length = Math.max(same.length, n.length);
      else step.notes.push({ at: n.start, length: n.length, midi: n.midi });
      steps.set(key, step);
    }
  }
  return [...steps.values()].sort((a, b) => a.at - b.at);
}

/** Whether every step is a single note, which is all the microphone can hear. */
export const oneAtATime = (steps: Step[]) => steps.every((s) => s.notes.length === 1);

/** The parts practised until somebody chooses: both hands of a piano piece, the tune of a choir's. */
export function usualParts(score: Score): string[] {
  const ids = score.lines.map((l) => l.id);
  return ids.length <= 2 ? ids : ids.slice(0, 1);
}

export interface Mark { at: number; midi: number; kind: 'right' | 'wrong' | 'missed' }

const samePitch = (a: number, b: number) => ((a - b) % 12) === 0;

/** A held note sung again counts as the next one after this long. */
export const AGAIN_MS = 260;

/** LEARN: waits at each step until all of it has been played. */
export class Learner {
  private index = 0;
  private got = new Set<number>();
  private slipped = false;
  private movedAt = -Infinity;
  private last: number | null = null;
  /** Steps played with no wrong key first. */
  clean = 0;
  readonly marks: Mark[] = [];

  constructor(readonly steps: Step[]) {}

  get step(): Step | null { return this.steps[this.index] ?? null; }
  get done(): boolean { return this.index >= this.steps.length; }
  /** The keys still wanted now. */
  get wanted(): number[] { return this.step ? this.step.notes.filter((n) => !this.got.has(n.midi)).map((n) => n.midi) : []; }

  /** A key was pressed. */
  press(midi: number, now = 0): 'right' | 'wrong' | 'moved' | 'finished' {
    const step = this.step;
    if (!step) return 'finished';
    if (!this.wanted.includes(midi)) {
      // Pressing a chord note twice is not a mistake.
      if (this.got.has(midi)) return 'right';
      this.slipped = true;
      return 'wrong';
    }
    this.got.add(midi);
    this.marks.push({ at: step.at, midi, kind: 'right' });
    if (this.wanted.length) return 'right';
    return this.move(now, midi);
  }

  /** The microphone heard this note, now. Counts in any octave; never wrong. */
  hear(midi: number, now: number): 'nothing' | 'moved' | 'finished' {
    const step = this.step;
    if (!step) return 'finished';
    const wanted = step.notes[0];
    if (step.notes.length !== 1 || !samePitch(wanted.midi, midi)) return 'nothing';
    // The note just finished, still sounding, is not yet the same note again.
    if (this.last !== null && samePitch(this.last, midi) && now - this.movedAt < AGAIN_MS) return 'nothing';
    this.marks.push({ at: step.at, midi: wanted.midi, kind: 'right' });
    return this.move(now, midi);
  }

  private move(now: number, midi: number): 'moved' | 'finished' {
    if (!this.slipped) this.clean++;
    this.slipped = false;
    this.got.clear();
    this.index++;
    this.movedAt = now;
    this.last = midi;
    return this.done ? 'finished' : 'moved';
  }

  /** Out of 100: steps found first time. */
  get score(): number { return this.steps.length ? Math.round((100 * this.clean) / this.steps.length) : 0; }
}

/** How far from its moment a note may be and still be that note, in seconds. */
export const EARLY_LATE_S = 0.25;

/**
 * PLAY: the music keeps going, and each note is judged. From where this
 * player's notes have been falling, not from the bare beat, so a speaker that
 * is late, or a steady lean, does not turn right notes into wrong ones.
 */
export class Judge {
  private readonly targets: (Target & { hit: boolean; over: boolean })[];
  readonly marks: Mark[] = [];
  private readonly feel = new Feel();
  right = 0;
  missed = 0;
  wrong = 0;

  /** `tempo` in quarter notes a minute, at which it is played. */
  constructor(steps: Step[], private readonly tempo: number) {
    this.targets = steps.flatMap((s) => s.notes.map((n) => ({ ...n, hit: false, over: false })));
  }

  private get slack(): number { return (EARLY_LATE_S * this.tempo) / 60; }
  private get lean(): number { return (this.feel.centre * this.tempo) / 60; }
  get total(): number { return this.targets.length; }
  /** How early or late the right notes were. */
  get timing(): Timing { return this.feel.timing; }

  /** A key was pressed at this moment of the piece. */
  press(midi: number, moment: number): Mark {
    const at = moment - this.lean;
    let best: (typeof this.targets)[number] | null = null;
    for (const t of this.targets) {
      if (t.at > at + this.slack) break;
      if (t.hit || t.over || t.midi !== midi || t.at < at - this.slack) continue;
      if (!best || Math.abs(t.at - at) < Math.abs(best.at - at)) best = t;
    }
    if (best) return this.hit(best, moment);
    const mark: Mark = { at: moment, midi, kind: 'wrong' };
    this.wrong++;
    this.marks.push(mark);
    return mark;
  }

  /**
   * The microphone heard this note at this moment: right for any note due or
   * being held. `began`: when that sound started, which is what was early or late.
   */
  hear(midi: number, moment: number, began = moment): Mark | null {
    const at = moment - this.lean;
    for (const t of this.targets) {
      if (t.at > at + this.slack) break;
      if (t.hit || t.over || !samePitch(t.midi, midi)) continue;
      if (at <= t.at + Math.max(this.slack, t.length)) return this.hit(t, began);
    }
    return null;
  }

  private hit(t: Target & { hit: boolean }, moment: number): Mark {
    t.hit = true;
    // A note still sounding from before was not begun for this one.
    if (Math.abs(moment - t.at) <= this.slack + Math.abs(this.lean)) this.feel.add(((moment - t.at) * 60) / this.tempo);
    this.right++;
    const mark: Mark = { at: t.at, midi: t.midi, kind: 'right' };
    this.marks.push(mark);
    return mark;
  }

  /** The music has got to `at`: whatever has gone by unplayed was missed. Returns the new misses. */
  pass(moment: number, heard = false): Mark[] {
    const at = moment - this.lean;
    const out: Mark[] = [];
    for (const t of this.targets) {
      if (t.at > at) break;
      if (t.hit || t.over) continue;
      if (at <= t.at + (heard ? Math.max(this.slack, t.length) : this.slack)) continue;
      t.over = true;
      this.missed++;
      const mark: Mark = { at: t.at, midi: t.midi, kind: 'missed' };
      this.marks.push(mark);
      out.push(mark);
    }
    return out;
  }

  /** Out of 100: notes right, less one for each key that is not in the music. */
  get score(): number {
    return this.total ? Math.round((100 * Math.max(0, this.right - this.wrong)) / this.total) : 0;
  }
}

// ---- THE KEYS SHOWN -----------------------------------------------------------

const BLACK = new Set([1, 3, 6, 8, 10]);
export const isBlack = (midi: number) => BLACK.has(((midi % 12) + 12) % 12);

/** The keys to show for these notes: from a C to a B, two octaves at least. */
export function keysFor(steps: Step[]): { low: number; high: number } {
  const midis = steps.flatMap((s) => s.notes.map((n) => n.midi));
  if (!midis.length) return { low: 60, high: 83 };
  let low = Math.floor(Math.min(...midis) / 12) * 12;
  let high = Math.floor(Math.max(...midis) / 12) * 12 + 11;
  if (high - low < 23) { if (low >= 60) low -= 12; else high += 12; }
  return { low: Math.max(0, low), high: Math.min(127, high) };
}

/** Only as much of the piano as the piece uses, from a C or an F to an E or a B: for watching it on a narrow screen. */
export function closeKeysFor(steps: Step[]): { low: number; high: number } {
  const midis = steps.flatMap((s) => s.notes.map((n) => n.midi));
  if (!midis.length) return { low: 60, high: 83 };
  let low = Math.min(...midis);
  let high = Math.max(...midis);
  while (low > 0 && low % 12 !== 0 && low % 12 !== 5) low--;
  while (high < 127 && high % 12 !== 4 && high % 12 !== 11) high++;
  while (high - low < 11) high += high % 12 === 4 ? 7 : 5;
  return { low, high: Math.min(127, high) };
}

// ---- THE BEAT -----------------------------------------------------------------

/** One beat as it is counted, in quarter notes: a 6/8 is counted in two, not six. */
export function beatOf(time: Score['time']): number {
  if (!time) return 1;
  if (time.beatType === 8 && time.beats > 3 && time.beats % 3 === 0) return 1.5;
  return 4 / time.beatType;
}

/** A bar to count in with, in quarter notes; two beats at least. */
export function countInOf(time: Score['time']): number {
  const beat = beatOf(time);
  return time ? Math.max(2 * beat, (time.beats * 4) / time.beatType) : 4;
}

/** The stretch of whole bars from the `first` to the `last`, counted from 1. */
export function barsStretch(score: Score, first: number, last: number): Stretch {
  const bars = score.bars?.length ? score.bars : [0];
  const a = Math.max(1, Math.min(bars.length, Math.round(first) || 1));
  const b = Math.max(a, Math.min(bars.length, Math.round(last) || bars.length));
  return { from: bars[a - 1], to: b < bars.length ? bars[b] : score.length };
}

/** Which bar a moment is in, counted from 1. */
export function barAt(score: Score, at: number): number {
  const bars = score.bars?.length ? score.bars : [0];
  let n = 1;
  for (let i = 0; i < bars.length && bars[i] <= at + 1e-6; i++) n = i + 1;
  return n;
}

/**
 * The two bars that went worst, to go over again: the one with the most
 * mistakes and the next, so the way out of it is practised too. Null when
 * there is nothing much to go over, or no smaller stretch to choose.
 */
export function hardBars(score: Score, marks: readonly Mark[]): { first: number; last: number } | null {
  const count = new Map<number, number>();
  for (const m of marks) if (m.kind !== 'right') { const b = barAt(score, m.at); count.set(b, (count.get(b) ?? 0) + 1); }
  const bars = score.bars?.length ?? 1;
  if (bars < 4 || !count.size) return null;
  const [worst] = [...count].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0];
  const first = Math.min(worst, bars - 1);
  return { first, last: first + 1 };
}

// ---- HOW IT HAS GONE, kept on this device -------------------------------------

export interface PracticeRecord { best: number; last: number; times: number }
export const RECORDS_MAX = 400;

/** Records read back from the device: only well-formed ones. */
export function cleanRecords(raw: unknown): { [piece: string]: PracticeRecord } {
  const out: { [piece: string]: PracticeRecord } = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  const percent = (n: unknown) => typeof n === 'number' && n >= 0 && n <= 100;
  for (const [id, r] of Object.entries(raw).slice(-RECORDS_MAX)) {
    const v = r as Partial<PracticeRecord> | null;
    if (!/^[\w:.-]{1,80}$/.test(id) || !v || !percent(v.best) || !percent(v.last) || !Number.isInteger(v.times) || v.times! < 1) continue;
    out[id] = { best: v.best!, last: v.last!, times: v.times! };
  }
  return out;
}

export function withResult(all: { [piece: string]: PracticeRecord }, piece: string, score: number): { [piece: string]: PracticeRecord } {
  const before = all[piece];
  const { [piece]: _old, ...rest } = all;
  const kept = Object.entries(rest).slice(-(RECORDS_MAX - 1));
  return { ...Object.fromEntries(kept), [piece]: { best: Math.max(before?.best ?? 0, score), last: score, times: (before?.times ?? 0) + 1 } };
}

// THE CANDLES, AND THE CHOIR. Right notes light the candles on the piano, and
// each flame brings in another voice of the piece, from the bass up.
export const CANDLES = 4;

/** How many are lit after this many right notes, of this many in the piece. */
export function candlesFor(right: number, notes: number): number {
  const each = Math.max(2, Math.min(5, Math.floor(notes / CANDLES)));
  return Math.max(0, Math.min(CANDLES, Math.floor(right / each)));
}

/** How many of the other voices sing by this many flames: all of them by the last flame but one. */
export function voicesFor(flames: number, others: number): number {
  return Math.min(others, Math.ceil((flames * others) / (CANDLES - 1)));
}
