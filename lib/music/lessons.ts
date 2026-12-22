// The Learn folder's lessons: five short books, from finding middle C to
// playing a hymn. Each lesson teaches ONE thing, says it in a sentence or two,
// and is a few bars long, so it can be finished in a minute and done again.
//
// Written for this app, or tunes so old nobody owns them. Every one is checked
// by tests/practice.mjs: each hand adds up, bar by bar.

import type { Tune } from '@/lib/music/tunes';

export interface Lesson extends Tune {
  /** What it teaches, in plain words. */
  teaches: string;
}
export interface Book { id: string; title: string; about: string; lessons: Lesson[] }

const right = (id: string, title: string, teaches: string, notes: string, more: Partial<Lesson> = {}): Lesson =>
  ({ id, title, teaches, beats: [4, 4], fifths: 0, tempo: 80, names: ['Right hand'], right: [notes], ...more });
const left = (id: string, title: string, teaches: string, notes: string, more: Partial<Lesson> = {}): Lesson =>
  ({ id, title, teaches, beats: [4, 4], fifths: 0, tempo: 80, names: ['Left hand'], left: [notes], ...more });
const both = (id: string, title: string, teaches: string, r: string, l: string, more: Partial<Lesson> = {}): Lesson =>
  ({ id, title, teaches, beats: [4, 4], fifths: 0, tempo: 80, names: ['Right hand', 'Left hand'], right: [r], left: [l], ...more });

const FIRST: Lesson[] = [
  right('first-c', 'Find middle C',
    'Middle C is the white key just left of the two black keys, nearest the middle. On the page it has a short line of its own under the staff.',
    'C4:1 C4:1 C4:1 C4:1 | C4:2 C4:2 | C4:1 C4:1 C4:2 | C4:4'),
  right('first-cde', 'C, D and E',
    'When notes step up the page, your fingers step up the keys: thumb on C, next finger on D, next on E.',
    'C4:1 D4:1 E4:2 | E4:1 D4:1 C4:2 | C4:1 D4:1 E4:1 D4:1 | C4:4'),
  right('first-five', 'Five fingers',
    'C, D, E, F, G: one finger to each key, and your hand never has to move.',
    'C4:1 D4:1 E4:1 F4:1 | G4:2 G4:2 | G4:1 F4:1 E4:1 D4:1 | C4:4'),
  right('first-skips', 'Steps and skips',
    'From a line to the next space is a step: the key beside it. From a line to the next line is a skip: miss one key out.',
    'C4:1 E4:1 G4:2 | G4:1 E4:1 C4:2 | D4:1 F4:1 E4:1 G4:1 | C4:4'),
  right('first-buns', 'Hot Cross Buns',
    'Your first whole tune. Four quick notes in a row are eighth notes: two of them fit in one beat.',
    'E4:1 D4:1 C4:2 | E4:1 D4:1 C4:2 | C4:0.5 C4:0.5 C4:0.5 C4:0.5 D4:0.5 D4:0.5 D4:0.5 D4:0.5 | E4:1 D4:1 C4:2', { by: 'Traditional' }),
  right('first-joy', 'Ode to Joy',
    'Beethoven wrote this great tune almost entirely in steps. A dot after a note makes it half as long again.',
    'E4:1 E4:1 F4:1 G4:1 | G4:1 F4:1 E4:1 D4:1 | C4:1 C4:1 D4:1 E4:1 | E4:1.5 D4:0.5 D4:2 | E4:1 E4:1 F4:1 G4:1 | G4:1 F4:1 E4:1 D4:1 | C4:1 C4:1 D4:1 E4:1 | D4:1.5 C4:0.5 C4:2', { by: 'Ludwig van Beethoven' }),
];

const RHYTHM: Lesson[] = [
  right('beat-lengths', 'Whole, half, quarter',
    'A hollow note with no stem lasts four beats, with a stem two, and a filled one a single beat. Count aloud as you play.',
    'C4:4 | C4:2 C4:2 | C4:1 C4:1 C4:1 C4:1 | C4:4'),
  right('beat-eighths', 'Eighth notes',
    'Eighth notes are joined by a beam. Say "one-and two-and" and play on every word.',
    'C4:1 C4:1 C4:0.5 C4:0.5 C4:1 | C4:0.5 C4:0.5 C4:1 C4:0.5 C4:0.5 C4:1 | C4:0.5 C4:0.5 C4:0.5 C4:0.5 C4:2 | C4:4'),
  right('beat-rests', 'Silence counts too',
    'A rest is a beat you leave empty. Keep counting through it, and lift your finger.',
    'C4:1 r:1 C4:1 r:1 | C4:1 C4:1 r:2 | r:1 C4:1 r:1 C4:1 | C4:4'),
  right('beat-dots', 'The dotted note',
    'A dot adds half a note’s length again. A dotted quarter and an eighth together fill two beats: long, short.',
    'C4:1.5 C4:0.5 C4:2 | C4:1.5 C4:0.5 C4:1 C4:1 | C4:3 C4:1 | C4:4'),
  right('beat-three', 'Three in a bar',
    'The 3 at the start says three beats to a bar, as in a waltz and in Amazing Grace. The first is the strongest.',
    'C4:1 C4:1 C4:1 | C4:2 C4:1 | C4:1 C4:0.5 C4:0.5 C4:1 | C4:3', { beats: [3, 4] }),
  right('beat-triplets', 'Triplets',
    'A small 3 over a group means three notes in the time of two. Say "tri-o-let", evenly.',
    'C4:1 C4:1 C4:1/3 C4:1/3 C4:1/3 C4:1 | C4:1/3 C4:1/3 C4:1/3 C4:1 C4:1/3 C4:1/3 C4:1/3 C4:1 | C4:4', { tempo: 66 }),
];

const HANDS: Lesson[] = [
  left('left-first', 'The left hand',
    'Low notes have their own sign, the bass clef. Its two dots sit either side of the line for F. Here your little finger is on C.',
    'C3:1 D3:1 E3:1 F3:1 | G3:2 G3:2 | G3:1 F3:1 E3:1 D3:1 | C3:4'),
  left('left-skips', 'Low steps and skips',
    'Exactly as in the right hand: a step is the next key, a skip misses one out.',
    'C3:1 E3:1 G3:1 E3:1 | F3:1 D3:1 G3:2 | G3:1 E3:1 F3:1 D3:1 | C3:4'),
  both('hands-turns', 'Hands take turns',
    'Two staves joined together are your two hands, played at the same time. Here one waits while the other plays.',
    'C4:1 D4:1 E4:2 | r:4 | E4:1 F4:1 G4:2 | r:4 | C4:4', 'r:4 | C3:1 D3:1 E3:2 | r:4 | E3:1 F3:1 G3:2 | C3:4'),
  both('hands-hold', 'Hold and move',
    'Notes straight above each other are played together. The left hand holds while the right hand walks.',
    'C4:1 D4:1 E4:1 F4:1 | G4:1 F4:1 E4:1 D4:1 | E4:1 G4:1 F4:1 D4:1 | C4:4', 'C3:4 | G3:4 | C3:2 G3:2 | C3:4', { tempo: 72 }),
  both('hands-star', 'Twinkle, Twinkle',
    'A tune everybody knows, over a simple bass. The right hand reaches up one key to A.',
    'C4:1 C4:1 G4:1 G4:1 | A4:1 A4:1 G4:2 | F4:1 F4:1 E4:1 E4:1 | D4:1 D4:1 C4:2', 'C3:2 E3:2 | F3:2 C3:2 | D3:2 C3:2 | G3:2 C3:2', { by: 'Traditional', tempo: 84 }),
];

const NOTE = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
const SHARPS = 'FCGDAEB';
/** A scale up and down, starting on `from`, in the key with this many sharps or flats. */
function scale(from: string, octave: number, fifths: number): string {
  const spell = (s: string) => (fifths > 0 && SHARPS.slice(0, fifths).includes(s) ? '#' : fifths < 0 && SHARPS.slice(7 + fifths).includes(s) ? 'b' : '');
  const at = (d: number) => {
    const i = NOTE.indexOf(from) + d;
    return `${NOTE[i % 7]}${spell(NOTE[i % 7])}${octave + Math.floor(i / 7)}`;
  };
  const up = [0, 1, 2, 3, 4, 5, 6, 7].map((d) => `${at(d)}:1`);
  const down = [6, 5, 4, 3, 2, 1].map((d) => `${at(d)}:1`);
  return [...up.slice(0, 4), '|', ...up.slice(4), '|', ...down.slice(0, 4), '|', ...down.slice(4), `${at(0)}:2`].join(' ');
}
const SCALES: Lesson[] = [
  right('scale-c', 'The scale of C', 'Eight steps from C to the next C, all on white keys. After the third finger, tuck your thumb under to F.', scale('C', 4, 0)),
  right('scale-g', 'G major and its sharp',
    'The sharp at the start sits on the line for F: play every F as the black key just above it. Without it the scale sounds wrong; listen.', scale('G', 4, 1), { fifths: 1 }),
  right('scale-f', 'F major and its flat', 'The flat at the start is for B: play every B as the black key just below it.', scale('F', 4, -1), { fifths: -1 }),
  right('scale-d', 'D major, two sharps', 'Now F and C are both raised. Many hymns are written in D.', scale('D', 4, 2), { fifths: 2 }),
  right('scale-am', 'A minor', 'The same white keys as C major, but starting on A. Hear how it turns thoughtful.', scale('A', 3, 0)),
  both('scale-c-both', 'C in both hands', 'The same scale, an octave apart. Go slowly: the thumbs pass at different times.', scale('C', 4, 0), scale('C', 3, 0), { tempo: 60 }),
];

const CHORDS: Lesson[] = [
  right('chord-c', 'The C chord', 'Play C, E and G one after another, then all at once. Every other key: that is a chord.',
    'C4:1 E4:1 G4:2 | C4+E4+G4:4 | C4:1 E4:1 G4:2 | C4+E4+G4:4'),
  right('chord-f', 'The F chord', 'The same shape, starting on F. Chords move by lifting the whole hand and setting it down.',
    'F4:1 A4:1 C5:2 | F4+A4+C5:4 | C4+E4+G4:4 | F4+A4+C5:4'),
  right('chord-g', 'The G chord', 'The same shape again, from G. With C, F and G you can accompany hundreds of songs.',
    'G4:1 B4:1 D5:2 | G4+B4+D5:4 | C4+E4+G4:2 G4+B4+D5:2 | C4+E4+G4:4'),
  right('chord-near', 'Chords that stay close', 'The same F and G, turned over so your hand hardly moves. The thumb stays on C, then goes one step down to B.',
    'C4+E4+G4:4 | C4+F4+A4:4 | B3+D4+G4:4 | C4+E4+G4:4'),
  right('chord-am', 'A sadder chord', 'A, C and E make A minor. Move from C to A minor and hear the colour change.',
    'C4+E4+G4:4 | A3+C4+E4:4 | C4+F4+A4:4 | B3+D4+G4:4 | C4+E4+G4:4'),
  both('chord-both', 'Chords with a bass', 'The left hand plays the chord’s own name, low down. Now you are accompanying.',
    'C4+E4+G4:4 | C4+F4+A4:4 | B3+D4+G4:4 | C4+E4+G4:4', 'C3:2 C3:2 | F3:2 F3:2 | G3:2 G3:2 | C3:4', { tempo: 72 }),
  both('chord-amen', 'Amen', 'F to C, slowly. Choirs have ended hymns with these two chords for centuries.',
    'C4+F4+A4:4 | C4+E4+G4:4', 'F3:4 | C3:4', { tempo: 60, words: 'A- men' }),
];

export const BOOKS: Book[] = [
  { id: 'first', title: 'First notes', about: 'Find the keys, read your first notes and play a real tune.', lessons: FIRST },
  { id: 'rhythm', title: 'Rhythm', about: 'How long each note lasts. One key only, so you can feel the beat.', lessons: RHYTHM },
  { id: 'hands', title: 'Two hands', about: 'The left hand, then both together.', lessons: HANDS },
  { id: 'scales', title: 'Scales and signs', about: 'What the signs at the start of a line mean.', lessons: SCALES },
  { id: 'chords', title: 'Chords', about: 'Three notes at once, and how songs are accompanied.', lessons: CHORDS },
];

/** Stars for a score out of 100. */
export const starsFor = (score: number) => (score >= 95 ? 3 : score >= 80 ? 2 : score >= 50 ? 1 : 0);
