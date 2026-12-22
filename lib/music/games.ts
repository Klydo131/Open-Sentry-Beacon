// The Learn folder's two games: what each asks, and whether the answer is
// right. Pure, with the dice handed in, so tests/practice.mjs plays them.
//
// Neither has a clock or a life to lose. They end when the round does.

import type { Tune } from '@/lib/music/tunes';

/** Two games to a level: a level opens the next when it has been done well. */
export const ROUND = 10;

export interface NoteLevel { id: string; label: string; clef: 'treble' | 'bass'; low: number; high: number }
/** White keys only: which line or space is which note. */
export const NOTE_LEVELS: NoteLevel[] = [
  { id: 'five', label: 'Middle C to G', clef: 'treble', low: 60, high: 67 },
  { id: 'treble', label: 'The treble clef', clef: 'treble', low: 60, high: 79 },
  { id: 'bass', label: 'The bass clef', clef: 'bass', low: 43, high: 60 },
];

const WHITE = [0, 2, 4, 5, 7, 9, 11];
const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
const isWhite = (midi: number) => WHITE.includes(midi % 12);

/** The next note to read: any in the level but the one just asked. */
export function nextNote(level: NoteLevel, before: number | null, dice: () => number): number {
  const all: number[] = [];
  for (let m = level.low; m <= level.high; m++) if (isWhite(m) && m !== before) all.push(m);
  return all[Math.min(all.length - 1, Math.floor(dice() * all.length))];
}

/** That one note, as a tune to draw. */
export function noteTune(level: NoteLevel, midi: number): Tune {
  const text = `${LETTERS[WHITE.indexOf(midi % 12)]}${Math.floor(midi / 12) - 1}:4`;
  return {
    id: 'note', title: 'A note', beats: [4, 4], fifths: 0, tempo: 80, names: ['Note'],
    ...(level.clef === 'treble' ? { right: [text] } : { left: [text] }),
  };
}

/** ECHO: a tune one note longer each time. Steps and small skips, inside five fingers. */
export const ECHO_START = 2;
export const ECHO_MAX = 8;
const FIVE = [60, 62, 64, 65, 67];
export function longerTune(tune: readonly number[], dice: () => number): number[] {
  const last = tune.length ? FIVE.indexOf(tune[tune.length - 1]) : -1;
  const near = FIVE.filter((_, i) => i !== last && (last < 0 || Math.abs(i - last) <= 2));
  return [...tune, near[Math.min(near.length - 1, Math.floor(dice() * near.length))]];
}
export function newTune(dice: () => number): number[] {
  let tune: number[] = [];
  while (tune.length < ECHO_START) tune = longerTune(tune, dice);
  return tune;
}
/** What has been played back so far, against the tune. */
export function echoed(tune: readonly number[], played: readonly number[]): 'so far' | 'right' | 'wrong' {
  if (played.some((m, i) => m !== tune[i])) return 'wrong';
  return played.length === tune.length ? 'right' : 'so far';
}
