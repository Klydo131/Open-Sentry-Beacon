// When a note was really played, and whether it was in time and in tune. Pure
// arithmetic, no browser, so tests/practice.mjs runs it.
//
// A computer schedules a sound and the ear hears it later: a few thousandths
// of a second from a wire, a fifth of a second or more from a Bluetooth
// speaker. Somebody playing with what they HEAR was marked late for it. Two
// things put that right. The browser says how long its sound takes to come
// out, where it knows (soundDelay). What it does not know is learned from the
// player: when every note is late by the same amount, that is the speaker or
// the player's own steady feel, so the next notes are judged from there.

/** The middle one. Zero of an empty list. */
export function median(list: readonly number[]): number {
  if (!list.length) return 0;
  const s = [...list].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

/** The longest delay believed: a browser that reports more is wrong. */
export const DELAY_MAX_S = 0.5;

/** How long after it is scheduled a sound is heard, in seconds, as far as the browser knows. */
export function soundDelay(audio: { outputLatency?: number; baseLatency?: number }): number {
  const said = audio.outputLatency || audio.baseLatency || 0;
  return Number.isFinite(said) ? Math.min(DELAY_MAX_S, Math.max(0, said)) : 0;
}

/**
 * How long after a note begins the microphone's reading of it shows: half the
 * stretch of sound it is measured over, and the phone's own way in.
 */
export const HEARD_LATE_S = 0.04;

/** Notes before a player's own feel is believed, how many are remembered, and the most it may move. */
export const FEEL_AFTER = 4;
const FEEL_KEEPS = 8;
export const FEEL_MAX_S = 0.15;

export interface Timing {
  /** Notes it is worked out from. */
  n: number;
  /** The middle note's distance from its beat, in seconds: late is more than 0. */
  middle: number;
  /** How far the notes are from that middle, usually. */
  spread: number;
}

/** How early or late each right note was. */
export class Feel {
  private readonly offs: number[] = [];
  add(off: number): void { this.offs.push(off); }

  /** Where this player's notes fall, for judging the next one, in seconds. */
  get centre(): number {
    if (this.offs.length < FEEL_AFTER) return 0;
    return Math.max(-FEEL_MAX_S, Math.min(FEEL_MAX_S, median(this.offs.slice(-FEEL_KEEPS))));
  }

  get timing(): Timing {
    const middle = median(this.offs);
    return { n: this.offs.length, middle, spread: median(this.offs.map((o) => Math.abs(o - middle))) };
  }
}

/** Too few to say anything true about. */
export const ENOUGH_NOTES = 6;

/** The timing in a sentence, or null when there is too little to go on. */
export function timingWords(t: Timing): string | null {
  if (t.n < ENOUGH_NOTES) return null;
  if (t.spread > 0.07) return 'Your timing moves about. Try it slower, with the metronome.';
  if (t.middle > 0.06) return 'Steady, a little after the beat. (A Bluetooth speaker can do this too.)';
  if (t.middle < -0.06) return 'Steady, a little ahead of the beat. Wait for the click.';
  return 'Steady, and right on the beat.';
}

/** How far a sung pitch is from the note meant, in hundredths of a semitone, in whatever octave it was sung. */
export function centsOff(sung: number, meant: number): number {
  const off = (sung - meant) * 100;
  return off - 1200 * Math.round(off / 1200);
}

/** Readings before the tuning is worth a word: about half a second of singing. */
export const ENOUGH_READINGS = 30;

/** Whether the notes sung sat low, high or true, or null when there is too little to go on. */
export function tuneWords(cents: readonly number[]): string | null {
  if (cents.length < ENOUGH_READINGS) return null;
  const middle = median(cents);
  if (Math.abs(middle) <= 15) return 'Your notes were in tune.';
  return middle < 0 ? 'Your notes sat a little low. Hear My note again, then reach up to it.' : 'Your notes sat a little high. Hear My note again, then ease down to it.';
}
