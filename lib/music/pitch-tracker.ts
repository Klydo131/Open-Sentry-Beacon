// From a stream of microphone windows to one steady, quick pitch: the part of
// the tuner between "pitchy found a frequency in these samples" and "this is
// the note to show".
//
// Reworked on 6 October 2026, when the owner reported. The first
// tuner took the median of its last five readings, 30 ms apart, so a new note
// showed only once three of them agreed; it always listened over 85 ms, which
// only a bass's low notes need; and it threw away readings a breathy voice
// makes. This one, measured by tests/the-music-room.mjs on the same sounds:
//
//   - LISTENS OVER THE SHORTEST WINDOW THAT IS ENOUGH. A note above about
//     190 Hz (a tenor's G and up) is read from the newest 2048 samples; a
//     lower one, or a doubtful one, from 4096. A window needs a few cycles of
//     the note in it, and a low note's cycles are longer.
//   - JUMPS TO A NEW NOTE AT ONCE, ONCE TWO READINGS AGREE. A reading more
//     than half a semitone from the one shown is held back for one frame; if
//     the next agrees, the display moves straight to it. One stray reading
//     never moves it.
//   - IGNORES OCTAVE SLIPS. The McLeod method can, on a single frame, land an
//     octave off; a reading an octave from two that agree is dropped.
//   - SMOOTHS ONLY WITHIN A NOTE, in cents, so the needle is steady on a held
//     note without lagging behind a change of note.
//   - HOLDS THE LAST NOTE FOR A MOMENT after the sound stops, so it can be
//     read, then clears.
//
// And on 14 October 2026, for singing practice., two things made-up
// voices showed it getting wrong (tests/e2e/_made-up-voice.js makes them):
//
//   - IT HEARS THE NOTE, NOT A LOUD OVERTONE. On "ee" at the top of a tenor's,
//     alto's or soprano's range one harmonic can sit on a resonance of the
//     mouth and be thirty times louder than the note itself. The McLeod method
//     takes the first repeat at least nine-tenths as good as the best, and the
//     harmonic's repeat is that good. Now a clearly better repeat that falls
//     between the harmonic's own (where only the note's can fall) wins.
//     (Before, such a note was read as silence, or, below 1600 Hz, as the
//     wrong note.) And the delays it looks at stop at half the window, as the
//     paper says, so a bass's low note is no longer lost to a chance repeat
//     near the end of it (see Ear, below).
//   - A WIDE VIBRATO IS ONE NOTE. An opera singer's vibrato swings 60 cents or
//     more either side, past the line between two notes, five or six times a
//     second. The letter flipped to the neighbour at every swing. A move of
//     less than a semitone and a half now has to move the average of the last
//     130 ms (most of one swing) as well; a bigger leap still shows at once.
//
// And on 23 December 2026, five things that recordings of real instruments and
// of 29 singers showed (docs/MUSIC-RESEARCH.md, "The tuner on real
// instruments"):
//
//   - IT LISTENS PAST THE ROOM. A rumble below the note, or a hiss above it,
//     made every reading doubtful: a quiet guitar was read a third of the
//     time. Both are now taken off before the pitch is looked for (Tone).
//   - A LOUD SECOND HARMONIC IS NOT THE NOTE. When the repeat twice or three
//     times as far along is nearly perfect and the first is not, the first
//     was the overtone (TWICE_SHARE, below).
//   - A STIFF STRING IS READ AT ITS NOTE. Its overtones run sharp and pull the
//     repeat with them, 5 to 10 cents on a piano. The note's own frequency is
//     measured instead (Ear.exact).
//   - A NOTE DYING AWAY STAYS THAT NOTE. Less is asked of a reading that agrees
//     with the note shown, and when only a string's overtones are left ringing
//     the letter no longer jumps up an octave.
//   - THE MAINS IS NOT A NOTE. A lamp's hum never starts a reading.
//
// Pure: no microphone, no clock of its own. The tuner feeds it windows and the
// time; the tests feed it made-up voices.

import { Autocorrelator } from 'pitchy';

/** The two windows. The short one answers sooner; the long one hears low notes. */
export const SHORT_WINDOW = 2048;
export const LONG_WINDOW = 4096;
/** Above this, the short window has enough cycles of the note in it. */
export const SHORT_ENOUGH_HZ = 190;
/** Clarity, 0 to 1: how alike the sound is to itself one period on. 1 is a perfect repeat. */
export const CLARITY_SHORT = 0.9;
export const CLARITY_LONG = 0.82;
/** The range a choir and its instruments live in. */
export const LOWEST_HZ = 55;
export const HIGHEST_HZ = 1600;
/** A reading further than this from the one shown is a new note, not a wobble. */
export const NEW_NOTE_CENTS = 50;
/** Two readings this close are the same note. */
export const AGREE_CENTS = 35;
/** An octave slip: this close to 1200 cents from the note shown. */
const OCTAVE_SLIP_CENTS = 80;
/**
 * A slip that keeps happening is not a slip. When this many readings in a row
 * agree on a note an octave from the one shown, it is the note shown that was
 * wrong (the first reading of a note, in the scrape of its start, can land an
 * octave out) and the tuner moves to them. Before 14 October 2026 it never
 * did: every right reading after a wrong first one was thrown away as a slip,
 * and the wrong octave stayed for the whole note.
 */
const SLIPS_TO_MOVE = 6;
/**
 * How much of each new reading goes into the shown pitch, within a note: about
 * an eighth of a second of memory at sixty frames a second, which averages a
 * singer's vibrato (five or six wobbles a second) into the note they mean.
 */
export const SMOOTHING = 0.12;
/** A reading this clear starts a note at once, without waiting for a second. */
export const CLARITY_AT_ONCE = 0.93;
/** After the sound stops, the last note stays this long. */
export const HOLD_MS = 450;
/**
 * A vibrato's swing, averaged out: most of one wobble at five or six a
 * second, so the average of this long stays within a semitone's half of the
 * note it circles. A move smaller than BIG_STEP_CENTS must move this average
 * too. (180 ms was tried first; on real singing it held a semitone step back
 * longer than it had to, and 130 does the same job on a vibrato.)
 */
export const VIBRATO_MS = 130;
export const BIG_STEP_CENTS = 150;
/** Readings the average needs before it can say a note has moved. */
const ENOUGH_READINGS = 5;
/**
 * Which repeat is the note. McLeod's rule: the first (the shortest delay) at
 * least KEY as alike as the best.
 *
 * Then one correction. A later repeat that is NOT a whole number of the first
 * one's periods away, and is clearly better (by NEAR_MIN, or by NEAR_SHARE of
 * what it leaves unexplained, whichever is more), means the first was a loud
 * overtone: a note's own repeats fall only on whole numbers of its period, an
 * overtone's fall in between. A repeat a whole number of periods on is never
 * taken over the first, however good it looks: far along the window there is
 * less of the sound to compare, and a chance match there is how a rough voice
 * was read an octave and a fifth low.
 */
const KEY = 0.9;
const NEAR_SHARE = 0.4;
const NEAR_MIN = 0.02;
/** How far from a whole number of periods a repeat must be to be an overtone's. */
const IN_BETWEEN = 0.12;

/**
 * The repeat two or three periods on, when it is this much better than the
 * first, is the note, and the first was its loud harmonic. It must leave less
 * than a third of what the first leaves unexplained: a rough voice's far
 * repeats are never that good beside its first.
 */
const TWICE_SHARE = 2;
const TWICE_MIN = 0.03;
/** What is kept of the sound before the pitch is looked for: the notes, not the rumble or the hiss. */
const RUMBLE_HZ = 80;
const HISS_HZ = 1500;
/** A reading that agrees with the note already shown may be this unclear. */
const CLARITY_FADING = 0.7;
/** Below this share of its loudest, a note is fading and its overtones may outlast it. */
const FADED = 0.3;
/** What a frame leaves of the loudest remembered: half is gone in two seconds and a half. */
const FORGETS = 0.995;
/** How many readings an octave up must then agree before the note is taken to have moved: a second. */
const SLIPS_WHEN_FADED = 60;
/**
 * The hum of the mains, [cycles a second, how far a reading may be from it, and
 * how far once a louder note has died away: what is left of the note bends it].
 * Sixty is halfway between A♯1 and B1, so there is room round it; fifty is a
 * third of a semitone above G1, so there is little. Its double is left alone:
 * a bass's G string passes 100 on its way to being tuned.
 */
const MAINS: readonly [hz: number, within: number, after: number][] = [[50, 0.3, 2], [60, 1, 2.5]];
/** With a bass guitar the notes on either side are played too: only the hum itself is refused. */
const MAINS_EXACT = 0.3;
/** Measuring the note itself: overtones looked at, how far one may sit from the ear's reading, and how weak the first may be. */
const OVERTONES = 4;
const EXACT_WITHIN_CENTS = 25;
const FIRST_STRONG = 0.15;
const OVERTONE_STRONG = 0.1;
/** Fewer cycles of the note than this in the window, and its louder overtones spill over the first: only they are used. */
const FIRST_CYCLES = 9;
/** One sample in this many is enough to measure an overtone, once the hiss is gone. */
const STRIDE = 4;

const cents = (hz: number, from: number) => 1200 * Math.log2(hz / from);

export interface Heard {
  /** The pitch to show, smoothed within the note. */
  hz: number;
  /** True while the sound has stopped and the last note is being held. */
  held: boolean;
  /**
   * This window's own reading, before any smoothing, or null when it had none
   * (while held). What a judge of a sung note averages: the voice itself.
   */
  raw: number | null;
}

/**
 * A filter that takes off what lies below (`low`) or above a frequency: the
 * usual second-order one, the browser's own BiquadFilterNode in arithmetic. It
 * is here rather than in the audio graph so the tests hear what the tuner does.
 */
class Tone {
  private readonly b0: number;
  private readonly b1: number;
  private readonly a1: number;
  private readonly a2: number;

  constructor(private readonly low: boolean, hz: number, rate: number) {
    const w = (2 * Math.PI * hz) / rate;
    const cos = Math.cos(w);
    const alpha = Math.sin(w) * Math.SQRT1_2;
    const a0 = 1 + alpha;
    this.b1 = (low ? -(1 + cos) : 1 - cos) / a0;
    this.b0 = Math.abs(this.b1) / 2;
    this.a1 = (-2 * cos) / a0;
    this.a2 = (1 - alpha) / a0;
  }

  /** `x` filtered into `y` (which may be `x`), as if its first sample had always been sounding. */
  run(x: ArrayLike<number>, y: Float64Array): void {
    const { b0, b1, a1, a2 } = this;
    let x1 = x[0], x2 = x1, y1 = this.low ? 0 : x1, y2 = y1;
    for (let i = 0; i < y.length; i++) {
      const v = x[i];
      const out = b0 * (v + x2) + b1 * x1 - a1 * y1 - a2 * y2;
      x2 = x1; x1 = v; y2 = y1; y1 = out;
      y[i] = out;
    }
  }
}

/**
 * One window's ear. McLeod's curve of how alike the sound is to itself after
 * every delay, worked out from pitchy's autocorrelation (an FFT, so every
 * delay at once), and the note read from it.
 *
 * Why not pitchy's own reading: it looks at every delay up to the whole
 * window. Past half the window too little of the sound overlaps itself to
 * judge, and there a bass's note can look like a perfect repeat by chance,
 * six periods on; pitchy then reads a note far too low, and the tuner had to
 * throw the reading away. The paper keeps to the first half, and so does this.
 */
class Ear {
  private readonly auto: Autocorrelator<Float64Array>;
  private readonly curve: Float64Array;
  /** The delays a note can have, in samples: from the highest to the lowest, with a semitone of room. */
  private readonly shortest: number;
  private readonly longest: number;
  /** A smooth window over three quarters of the samples: see partial(). */
  private readonly fade: Float64Array;

  constructor(private readonly size: number, private readonly rate: number, lowest: number) {
    this.auto = Autocorrelator.forFloat64Array(size);
    this.curve = new Float64Array(size);
    const n = (size * 3) / 4 / STRIDE;
    this.fade = Float64Array.from({ length: n }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * (i + 0.5)) / n));
    this.shortest = Math.max(2, Math.floor(rate / HIGHEST_HZ / 1.06));
    this.longest = Math.min(size >> 1, Math.ceil((rate / lowest) * 1.06));
  }

  /** The pitch in a window of `size` samples, and how clear it is; [0, 0] for none. */
  hear(x: Float64Array): [hz: number, clarity: number] {
    const c = this.curve;
    const n = this.size;
    this.auto.autocorrelate(x, c);
    // Normalised by the sound's own strength at each delay (the paper's m'),
    // so a repeat reads 1 however loud it is.
    let m = 2 * c[0];
    if (!(m > 0)) return [0, 0];
    for (let i = 0; i <= this.longest + 1; i++) {
      c[i] = m > 0 ? (2 * c[i]) / m : 0;
      m -= x[i] * x[i] + x[n - 1 - i] * x[n - 1 - i];
    }
    // The key maxima: the highest point between each rise through zero and the
    // next fall through it.
    const peaks: number[] = [];
    let looking = false;
    let at = -1;
    for (let i = 1; i <= this.longest; i++) {
      if (c[i - 1] <= 0 && c[i] > 0) { looking = true; at = i; }
      else if (c[i - 1] > 0 && c[i] <= 0) { if (looking && at >= this.shortest) peaks.push(at); looking = false; }
      else if (looking && c[i] > c[at]) at = i;
    }
    if (looking && at >= this.shortest && at < this.longest) peaks.push(at);
    if (!peaks.length) return [0, 0];
    let top = 0;
    for (const p of peaks) top = Math.max(top, c[p]);
    let lag = peaks.find((p) => c[p] >= KEY * top) as number;
    for (const q of peaks) {
      if (q <= lag) continue;
      const times = q / lag;
      if (Math.abs(times - Math.round(times)) > IN_BETWEEN && c[q] - c[lag] >= Math.max(NEAR_MIN, NEAR_SHARE * (1 - c[q]))) lag = q;
      else if (Math.abs(times - Math.round(times)) <= IN_BETWEEN && Math.round(times) <= 3 && c[q] - c[lag] >= Math.max(TWICE_MIN, TWICE_SHARE * (1 - c[q]))) lag = q;
    }
    // Between two samples, by a parabola through the peak and its neighbours.
    const y0 = c[lag - 1], y1 = c[lag], y2 = c[lag + 1];
    const bend = y0 - 2 * y1 + y2;
    const shift = bend < 0 ? Math.max(-0.5, Math.min(0.5, (0.5 * (y0 - y2)) / bend)) : 0;
    return [this.exact(x, this.rate / (lag + shift)), Math.min(1, y1 - 0.25 * (y0 - y2) * shift)];
  }

  /**
   * The note itself, given the ear's reading of it. A repeat is an average over
   * every overtone, and a stiff string's overtones are sharp: the nth sits at
   * n·f·√(1 + B·n²). So the first is measured by itself; where a small
   * microphone has lost it, it is worked out from the ones above by fitting f
   * and B. On a voice or a pipe, B is nought and this changes nothing.
   */
  private exact(x: Float64Array, hz: number): number {
    const near = (f: number) => Math.abs(cents(f, hz)) < EXACT_WITHIN_CENTS;
    const got: [n: number, hz: number, loud: number][] = [];
    let top = 0;
    for (let n = 1; n <= OVERTONES && n * hz * STRIDE * 2.5 < this.rate; n++) {
      const [f, loud] = this.partial(x, n * hz);
      got.push([n, f / n, loud]);
      top = Math.max(top, loud);
    }
    if (!got.length) return hz;
    const first = hz * this.size >= FIRST_CYCLES * this.rate;
    if (first && near(got[0][1]) && got[0][2] > FIRST_STRONG * top) return got[0][1];
    // A straight line through (f/hz)² against n², the louder counting for more.
    let w = 0, u = 0, v = 0, uu = 0, uv = 0, used = 0;
    for (const [n, f, loud] of got) {
      if (!near(f) || loud < OVERTONE_STRONG * top || (n === 1 && !first)) continue;
      const weight = loud * n * n, a = n * n, b = (f / hz) ** 2 - 1;
      w += weight; u += weight * a; v += weight * b; uu += weight * a * a; uv += weight * a * b;
      used++;
    }
    // Nothing above it to speak of: a pure tone, whose own frequency it is.
    if (used < 2) return near(got[0][1]) && got[0][2] === top ? got[0][1] : hz;
    const stiff = Math.max(0, (w * uv - u * v) / (w * uu - u * u));
    const f = hz * Math.sqrt(1 + (v - stiff * u) / w + stiff);
    return near(f) ? f : hz;
  }

  /**
   * One overtone's own frequency, and how loud it is: how far its phase turns
   * between the first three quarters of the window and the last.
   */
  private partial(x: Float64Array, hz: number): [hz: number, loud: number] {
    const hop = this.size / 4;
    const w = (2 * Math.PI * hz) / this.rate;
    const cos = Math.cos(w * STRIDE), sin = Math.sin(w * STRIDE);
    let c = 1, s = 0, r0 = 0, i0 = 0, r1 = 0, i1 = 0;
    for (let k = 0, i = 0; k < this.fade.length; k++, i += STRIDE) {
      const a = this.fade[k] * x[i], b = this.fade[k] * x[i + hop];
      r0 += a * c; i0 += a * s; r1 += b * c; i1 += b * s;
      const next = c * cos - s * sin;
      s = c * sin + s * cos;
      c = next;
    }
    let turn = Math.atan2(r1 * i0 - i1 * r0, r1 * r0 + i1 * i0) - w * hop;
    turn -= 2 * Math.PI * Math.round(turn / (2 * Math.PI));
    return [hz + ((turn / hop) * this.rate) / (2 * Math.PI), Math.hypot(r1, i1)];
  }
}

export class PitchTracker {
  private readonly short: Ear;
  private readonly long: Ear;
  private readonly rumble: Tone;
  private readonly hiss: Tone;
  /** The window with the rumble and the hiss taken off. */
  private readonly sound = new Float64Array(LONG_WINDOW);
  /** How loud the newest reading is, and the loudest of the last few seconds. */
  private loud = 0;
  private loudest = 0;
  private shown: number | null = null;
  private pending: number | null = null;
  private lastAt = -Infinity;
  /** Readings in a row an octave from the note shown, and where they agree. */
  private slips = 0;
  private slipHz: number | null = null;
  /** The last VIBRATO_MS of readings, in cents from A4, for the average. */
  private recent: { at: number; cents: number }[] = [];

  /** `lowest`: how low to listen. Lower than a voice only when asked, or the hum of a lamp is read as a note. */
  constructor(sampleRate: number, readonly lowest = LOWEST_HZ) {
    this.short = new Ear(SHORT_WINDOW, sampleRate, lowest);
    this.long = new Ear(LONG_WINDOW, sampleRate, lowest);
    // Never above the lowest note asked for; for a voice, just under a bass's
    // low E, whose overtones carry anything lower.
    this.rumble = new Tone(true, lowest === LOWEST_HZ ? RUMBLE_HZ : lowest * 0.85, sampleRate);
    this.hiss = new Tone(false, HISS_HZ, sampleRate);
  }

  /** Forget everything: a new start. */
  reset(): void {
    this.shown = null;
    this.pending = null;
    this.lastAt = -Infinity;
    this.recent = [];
    this.slips = 0;
    this.slipHz = null;
    this.loudest = 0;
  }

  /**
   * One raw reading from a window of LONG_WINDOW samples (the newest last), or
   * null if there is no clear single pitch in it. Exported for the tests.
   */
  measure(samples: Float32Array): [hz: number, clarity: number] | null {
    const all = this.sound;
    this.rumble.run(samples.subarray(samples.length - LONG_WINDOW), all);
    this.hiss.run(all, all);
    const newest = all.subarray(LONG_WINDOW - SHORT_WINDOW);
    let energy = 0;
    for (let i = 0; i < SHORT_WINDOW; i++) energy += newest[i] * newest[i];
    this.loud = Math.sqrt(energy / SHORT_WINDOW);
    this.loudest = Math.max(this.loud, this.loudest * FORGETS);
    const faded = this.loud < FADED * this.loudest;
    const agrees = (hz: number) => this.shown !== null && Math.abs(cents(hz, this.shown)) <= NEW_NOTE_CENTS;
    const clear = (hz: number, clarity: number, usual: number) => clarity >= usual || (clarity >= CLARITY_FADING && agrees(hz));

    const [quick, quickClarity] = this.short.hear(newest);
    if (clear(quick, quickClarity, CLARITY_SHORT) && quick >= SHORT_ENOUGH_HZ && quick <= HIGHEST_HZ) return [quick, quickClarity];
    const [slow, slowClarity] = this.long.hear(all);
    // The mains never starts a note, nor takes over from one that has died away;
    // a string turned past it is still followed.
    if (MAINS.some(([hz, within, after]) => Math.abs(slow - hz) < (this.lowest < LOWEST_HZ ? MAINS_EXACT : faded ? after : within)) && (faded || !agrees(slow))) return null;
    if (clear(slow, slowClarity, CLARITY_LONG) && slow >= this.lowest && slow <= HIGHEST_HZ) return [slow, slowClarity];
    // A low note under a vibrato bends further across the long window than
    // across the short one: when the long one cannot say, a clear short one may.
    if (quickClarity >= CLARITY_SHORT && quick >= this.lowest && quick <= HIGHEST_HZ) return [quick, quickClarity];
    return null;
  }

  /** Feed one window, at `now` milliseconds. What to show, or null for nothing. */
  push(samples: Float32Array, now: number): Heard | null {
    const heard = this.measure(samples);
    if (heard === null) return this.quiet(now);
    const [hz, clarity] = heard;
    this.lastAt = now;

    if (this.shown === null) {
      // The first sound after silence: shown at once if it is very clear, or
      // if the reading before it agreed.
      if (clarity >= CLARITY_AT_ONCE || (this.pending !== null && Math.abs(cents(hz, this.pending)) <= AGREE_CENTS)) {
        this.shown = hz;
        this.pending = null;
        this.remember(hz, now);
      } else {
        this.pending = hz;
        return null;
      }
      return { hz: this.shown, held: false, raw: hz };
    }

    const off = cents(hz, this.shown);
    // An octave from the note shown, with nothing yet to say the note has
    // really moved: one frame of the method landing on a harmonic.
    const slip = Math.abs(off) > NEW_NOTE_CENTS && Math.abs(Math.abs(off) - 1200) <= OCTAVE_SLIP_CENTS;
    if (slip) {
      if (this.slipHz !== null && Math.abs(cents(hz, this.slipHz)) <= AGREE_CENTS) this.slips++;
      else { this.slipHz = hz; this.slips = 1; }
      // An octave up from a note that has nearly died away is that note's
      // overtones, still ringing: much slower to be believed.
      const enough = off > 0 && this.loud < FADED * this.loudest ? SLIPS_WHEN_FADED : SLIPS_TO_MOVE;
      if (this.slips >= enough) {
        // Not a slip: the note shown was an octave out. Move, and start afresh.
        this.shown = hz;
        this.pending = null;
        this.slips = 0;
        this.slipHz = null;
        this.recent = [];
        this.remember(hz, now);
        return { hz, held: false, raw: hz };
      }
    } else {
      this.slips = 0;
      this.slipHz = null;
      this.remember(hz, now);
    }
    if (Math.abs(off) > NEW_NOTE_CENTS) {
      if (this.pending !== null && Math.abs(cents(hz, this.pending)) <= AGREE_CENTS && this.moved(off)) {
        // Two readings agree on a new note, and it is not a vibrato's swing:
        // go straight there.
        this.shown = hz;
        this.pending = null;
      } else if (slip) {
        this.pending = null;
      } else {
        // A swing past the line, or the first sign of a new note. It is
        // smoothed in like any other reading: leaving the far swings out made
        // the needle sit off the middle of a wide vibrato, and stay there.
        this.pending = hz;
        this.shown = this.shown * 2 ** ((SMOOTHING * off) / 1200);
      }
      return { hz: this.shown, held: false, raw: slip ? null : hz };
    }

    // The same note: smoothed, in cents, so a wobble does not shake the needle.
    this.pending = null;
    this.shown = this.shown * 2 ** ((SMOOTHING * off) / 1200);
    return { hz: this.shown, held: false, raw: hz };
  }

  /** Keep a reading for the average, and forget those older than a swing. */
  private remember(hz: number, now: number): void {
    this.recent.push({ at: now, cents: cents(hz, 440) });
    while (this.recent.length && now - this.recent[0].at > VIBRATO_MS) this.recent.shift();
  }

  /**
   * Whether a reading `off` cents from the note shown is a new note rather
   * than a vibrato swinging past the line between two notes. A leap is; a
   * smaller move is when the average of the last swing has moved as well.
   */
  private moved(off: number): boolean {
    if (Math.abs(off) >= BIG_STEP_CENTS) return true;
    if (this.shown === null) return true;
    // Too few readings to see a whole swing (a low note under a wide vibrato
    // is read only at the top and bottom of each swing): an average of one
    // end of it would look like a new note, so the note shown stays.
    const r = this.recent;
    if (r.length < ENOUGH_READINGS || r[r.length - 1].at - r[0].at < VIBRATO_MS / 2) return false;
    const average = r.reduce((t, q) => t + q.cents, 0) / r.length;
    return Math.abs(average - cents(this.shown, 440)) > NEW_NOTE_CENTS;
  }

  private quiet(now: number): Heard | null {
    this.pending = null;
    this.slips = 0;
    this.slipHz = null;
    if (this.shown === null) return null;
    if (now - this.lastAt <= HOLD_MS) return { hz: this.shown, held: true, raw: null };
    this.shown = null;
    this.recent = [];
    return null;
  }
}
