// Tuning a stringed instrument: which string is sounding, which way to turn
// its peg, and when it may be ticked off. Pure arithmetic, no browser, so
// tests/the-music-room.mjs runs it.

export type StringedId = 'guitar' | 'ukulele' | 'bass' | 'violin';
export interface Stringed {
  id: StringedId;
  name: string;
  /** Its open strings in the order they lie, as MIDI numbers, in the usual tuning. */
  strings: readonly number[];
  /**
   * How low to listen with it, where that is not a voice's range: an octave
   * under its lowest string, so a slack one is still heard and a lamp's hum is
   * not; or, for a bass guitar, under its 41 Hz.
   */
  lowest?: number;
}

/** The lowest note to listen for with a bass guitar, whose bottom string is 41 Hz. */
export const BASS_LOWEST_HZ = 36;

export const STRINGED: readonly Stringed[] = [
  { id: 'guitar', name: 'Guitar', strings: [40, 45, 50, 55, 59, 64] },
  { id: 'ukulele', name: 'Ukulele', strings: [67, 60, 64, 69], lowest: 130 },
  { id: 'bass', name: 'Bass', strings: [28, 33, 38, 43], lowest: BASS_LOWEST_HZ },
  { id: 'violin', name: 'Violin', strings: [55, 62, 69, 76], lowest: 97 },
];

/** This close, in cents, is in tune. Tighter than for a voice: a string stays where it is put. */
export const STRING_IN_TUNE = 3;

/**
 * The string sounding, and how far it is from its note in cents. The nearest,
 * unless somebody has said which one they are tuning: a new string can start a
 * long way from its note, nearer to its neighbour's.
 */
export function stringHeard(strings: readonly number[], semitones: number, chosen: number | null = null): { index: number; cents: number } {
  let index = chosen ?? 0;
  if (chosen === null) strings.forEach((s, i) => { if (Math.abs(s - semitones) < Math.abs(strings[index] - semitones)) index = i; });
  return { index, cents: (semitones - strings[index]) * 100 };
}

/** What to do with the peg. */
export function pegWords(cents: number): string {
  const far = Math.abs(cents);
  if (far <= STRING_IN_TUNE) return '✓ In tune';
  if (cents > 250) return 'Too tight! Loosen it';
  const how = far <= 12 ? ' a hair' : far <= 50 ? ' a little' : '';
  return `${cents < 0 ? '↑ Tighten' : '↓ Loosen'}${how}`;
}

/** How long a string must stay in tune before it is ticked: a peg passing through is not tuned. */
export const TICK_MS = 700;

/** Which strings have been tuned. */
export class StringTicks {
  readonly done = new Set<number>();
  private on = -1;
  private since = 0;
  /** One reading. True when this string has just been tuned. */
  hear(index: number, cents: number, now: number): boolean {
    if (Math.abs(cents) > STRING_IN_TUNE) {
      this.on = -1;
      // Turned well away again: no longer tuned.
      if (Math.abs(cents) > 4 * STRING_IN_TUNE && Math.abs(cents) < 250) this.done.delete(index);
      return false;
    }
    if (this.on !== index) { this.on = index; this.since = now; return false; }
    if (now - this.since < TICK_MS || this.done.has(index)) return false;
    this.done.add(index);
    return true;
  }
  /** The sound stopped. */
  rest(): void { this.on = -1; }
}
