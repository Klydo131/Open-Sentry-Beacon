// The Band (Play): four players who keep time, and ten bells to ring over them.
// Asked for on 22 December 2026, to be fun for somebody who plays nothing.
//
// THE BELLS CANNOT BE WRONG. They are the five notes of the key's pentatonic
// scale, twice over, and every chord the band plays is built in the same key,
// so nothing a person rings can clash. Why this and not points or a contest:
// docs/MUSIC-RESEARCH.md.
//
// A tune is where each bell was rung in four bars. No sound is recorded.

import { chordsInKey, type SongKey } from '@/lib/music/play';

export const PLAYERS = ['drum', 'shaker', 'bass', 'organ'] as const;
export type Player = (typeof PLAYERS)[number];
export const PLAYER_NAME: Record<Player, string> = { drum: 'Drum', shaker: 'Shaker', bass: 'Bass', organ: 'Organ' };

/** Four bars of sixteen steps, then round again. */
export const BAND_STEPS = 64;
export const BELLS = 10;

export interface Style {
  id: string;
  name: string;
  key: SongKey;
  bpm: number;
  /** One chord a bar, by its place in the key. */
  chords: [string, string, string, string];
  /** The steps of a bar each player sounds on. */
  drum: number[];
  snare: number[];
  shaker: number[];
  bass: number[];
  /** Where the organ starts its chord again. */
  organ: number[];
}

export const STYLES: Style[] = [
  { id: 'joyful', name: 'Joyful', key: 'G', bpm: 112, chords: ['I', 'V', 'vi', 'IV'], drum: [0, 6, 8], snare: [4, 12], shaker: [0, 2, 4, 6, 8, 10, 12, 14], bass: [0, 6, 8, 14], organ: [0] },
  { id: 'gentle', name: 'Gentle', key: 'F', bpm: 72, chords: ['I', 'vi', 'IV', 'V'], drum: [0], snare: [8], shaker: [4, 12], bass: [0, 8], organ: [0] },
  { id: 'marching', name: 'Marching', key: 'D', bpm: 104, chords: ['I', 'IV', 'I', 'V'], drum: [0, 4, 8, 12], snare: [2, 6, 10, 14, 15], shaker: [4, 12], bass: [0, 8], organ: [0, 4, 8, 12] },
  { id: 'clapping', name: 'Clapping', key: 'A', bpm: 124, chords: ['I', 'I', 'IV', 'V'], drum: [0, 3, 8, 11], snare: [4, 12], shaker: [2, 6, 10, 14], bass: [0, 3, 6, 8, 11, 14], organ: [2, 6, 10, 14] },
];

const ROOT: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9 };
const FIVE = [0, 2, 4, 7, 9];
/** The ten bells of a style, low to high, from G4 up. */
export function bellsOf(style: Style): number[] {
  const root = ROOT[style.key[0]] + 60;
  const low = root < 65 ? root + 12 : root;
  return Array.from({ length: BELLS }, (_, i) => low + FIVE[i % 5] + 12 * Math.floor(i / 5));
}

/** One sound of the band. */
export type Sound = { player: Player; kind: 'kick' | 'snare' | 'hat' } | { player: Player; kind: 'notes'; midis: number[]; steps: number };

/** What the band plays on one step of the four bars. */
export function bandAt(style: Style, step: number): Sound[] {
  const at = step % 16;
  const chord = chordsInKey(style.key).find((c) => c.roman === style.chords[Math.floor(step / 16) % 4])!;
  const out: Sound[] = [];
  if (style.drum.includes(at)) out.push({ player: 'drum', kind: 'kick' });
  if (style.snare.includes(at)) out.push({ player: 'drum', kind: 'snare' });
  if (style.shaker.includes(at)) out.push({ player: 'shaker', kind: 'hat' });
  const until = (steps: number[]) => (steps.find((s) => s > at) ?? 16) - at;
  // The bass: the chord's lowest note, brought down between E1 and D#2 and up an octave for a phone to sound.
  if (style.bass.includes(at)) out.push({ player: 'bass', kind: 'notes', midis: [((chord.midis[0] - 40) % 12 + 12) % 12 + 40], steps: until(style.bass) });
  if (style.organ.includes(at)) out.push({ player: 'organ', kind: 'notes', midis: chord.midis, steps: until(style.organ) });
  return out;
}

/** One bell rung in the tune. */
export interface Ring { step: number; bell: number }

/** A tune no longer than this: every step can still be heard apart. */
export const RINGS_MAX = 128;

/** The tune with one more ring in it, each bell once to a step. The oldest goes when it is full. */
export function withRing(tune: Ring[], ring: Ring): Ring[] {
  if (tune.some((r) => r.step === ring.step && r.bell === ring.bell)) return tune;
  return [...tune, ring].slice(-RINGS_MAX);
}

export interface BandKept { style: string; tune: Ring[] }

/** Read back from the device: only a known style, and rings that are in the four bars. */
export function cleanBand(raw: unknown): BandKept {
  const v = (raw && typeof raw === 'object' ? raw : {}) as { style?: unknown; tune?: unknown };
  const style = STYLES.find((s) => s.id === v.style)?.id ?? STYLES[0].id;
  let tune: Ring[] = [];
  for (const r of Array.isArray(v.tune) ? v.tune.slice(0, RINGS_MAX) : []) {
    const inside = (n: unknown, max: number): n is number => Number.isInteger(n) && (n as number) >= 0 && (n as number) < max;
    if (r && typeof r === 'object' && inside(r.step, BAND_STEPS) && inside(r.bell, BELLS)) tune = withRing(tune, { step: r.step, bell: r.bell });
  }
  return { style, tune };
}
