// Guided study: seven people who met Jesus, one meeting at a time.
//
// 24 December 2026. A page of headings leaves a new reader alone with it. Here
// the passage is read aloud by a person, then four short questions, one to a
// screen: look, say it in your own words with the passage put away, choose one
// thing to do, and write a question for whoever walks with you. The answers
// become an ordinary page of the reader's own.
//
// A PERSON'S VOICE, NEVER A MACHINE'S. Scripture does not change, so one good
// reading serves everybody: no voice is made on the device and no words are
// sent away to be spoken. Two whole Bibles were read by one man each and given
// away (public/bible/aloud/CREDITS.txt), so the reader chooses the words as well.
//
// NOTHING IS MARKED. No score, no right answer, no count of days, and nobody
// else is told that a study was begun.

import type { Version } from '@/lib/study/bible';
import type { Role } from '@/lib/types';

export interface Meeting {
  id: string;
  /** Who met him, as the card says it. */
  who: string;
  about: string;
  chapter: number;
  from: number;
  to: number;
  /** When each verse begins, in seconds into each reading. */
  at: Record<Version, number[]>;
  /** What to look for: about the words on the page, never a test. */
  look: string;
  /** What to put in one's own words. */
  say: string;
}

export const BOOK = 'JHN';

/** Who reads, and what the choice is called. */
export const READERS: Record<Version, { bible: string; by: string }> = {
  kjv: { bible: 'King James', by: 'Michael Armenta, for LibriVox' },
  bsb: { bible: 'Today’s English', by: 'Barry Hays' },
};

export const MEETINGS: Meeting[] = [
  {
    id: 'first-two', who: 'The first two', chapter: 1, from: 35, to: 42,
    about: 'They followed him, and he asked what they were looking for.',
    at: {
      kjv: [0, 6.4, 14.4, 20.9, 39.0, 51.3, 58.2, 70.5],
      bsb: [0, 4.9, 10.4, 15.2, 27.0, 37.6, 44.2, 53.4],
    },
    look: 'What does Jesus ask them, and what does he offer?',
    say: 'What happened to these two, and who did Andrew tell first?',
  },
  {
    id: 'nicodemus', who: 'Nicodemus', chapter: 3, from: 1, to: 17,
    about: 'A teacher who came at night with his questions.',
    at: {
      kjv: [0, 6.3, 23.2, 34.7, 45.0, 57.1, 64.1, 68.1, 80.8, 87.2, 95.4, 104.6, 111.0, 121.8, 129.3, 135.0, 145.2],
      bsb: [0, 6.4, 19.2, 28.1, 36.9, 46.9, 51.8, 56.2, 68.6, 72.9, 79.3, 90.9, 100.2, 107.2, 113.9, 118.8, 130.5],
    },
    look: 'Which picture stays with you: birth, wind, or something lifted up?',
    say: 'What was Jesus telling Nicodemus? Say it as you would to a friend.',
  },
  {
    id: 'the-well', who: 'The woman at the well', chapter: 4, from: 5, to: 26,
    about: 'She came for water and met someone who knew her.',
    at: {
      kjv: [0, 9.8, 22.0, 30.2, 35.2, 51.0, 66.8, 78.0, 87.5, 94.9, 110.5, 120.8, 128.1, 141.6, 152.4, 160.4, 167.3, 179.7, 188.0, 201.0, 210.8, 222.4],
      bsb: [0, 9.1, 18.5, 24.9, 29.1, 40.0, 51.3, 61.2, 70.8, 76.5, 89.7, 99.0, 103.4, 112.4, 120.9, 125.9, 134.1, 143.8, 151.6, 163.7, 170.3, 180.7],
    },
    look: 'What does Jesus know about her, and how does he speak to her?',
    say: 'What is the living water? Say it in words a child would follow.',
  },
  {
    id: 'born-blind', who: 'The man born blind', chapter: 9, from: 1, to: 12,
    about: 'Everyone asked whose fault it was. Jesus did not.',
    at: {
      kjv: [0, 5.9, 16.6, 26.8, 35.4, 42.5, 52.9, 68.0, 78.0, 89.2, 94.8, 111.3],
      bsb: [0, 4.8, 13.5, 21.8, 30.7, 35.1, 42.8, 53.6, 62.5, 71.6, 74.2, 87.5],
    },
    look: 'What does Jesus do, and what does he ask the man to do?',
    say: 'Tell the man’s story the way he might tell it that evening.',
  },
  {
    id: 'martha-and-mary', who: 'Martha and Mary', chapter: 11, from: 20, to: 44,
    about: 'Their brother had died, and Jesus wept.',
    at: {
      kjv: [0, 10.8, 20.8, 28.4, 35.6, 45.0, 58.0, 66.8, 78.1, 92.1, 97.6, 104.4, 119.2, 136.0, 147.3, 158.6, 161.3, 166.8, 177.0, 187.4, 203.9, 215.4, 230.5, 243.1, 254.0],
      bsb: [0, 8.7, 14.7, 20.6, 24.7, 31.1, 41.0, 48.0, 57.6, 67.3, 73.0, 79.6, 91.4, 101.3, 111.1, 117.4, 119.8, 124.1, 133.0, 142.6, 154.9, 162.4, 171.7, 182.6, 189.9],
    },
    look: 'Two sisters say the same words to Jesus. How does he answer each one?',
    say: 'What does Jesus show here about grief, and about himself?',
  },
  {
    id: 'mary-magdalene', who: 'Mary Magdalene', chapter: 20, from: 11, to: 18,
    about: 'She was weeping by the tomb until he said her name.',
    at: {
      kjv: [0, 11.5, 22.4, 38.0, 50.8, 72.9, 87.6, 106.7],
      bsb: [0, 8.2, 17.5, 27.3, 36.7, 51.6, 60.5, 75.6],
    },
    look: 'When does Mary know that it is Jesus?',
    say: 'What changed for Mary that morning, and what was she sent to say?',
  },
  {
    id: 'peter', who: 'Peter', chapter: 21, from: 15, to: 19,
    about: 'He had failed his friend. Breakfast was waiting.',
    at: {
      kjv: [0, 24.0, 45.7, 75.2, 98.5],
      bsb: [0, 17.8, 31.5, 52.1, 68.6],
    },
    look: 'What does Jesus ask, how many times, and what does he give Peter to do?',
    say: 'What was Jesus doing for Peter? Say it in your own words.',
  },
];

export type AnswerKey = 'look' | 'say' | 'live' | 'ask';
export type Answers = Record<AnswerKey, string>;
export const NO_ANSWERS: Answers = { look: '', say: '', live: '', ask: '' };
export const ANSWER_KEYS: AnswerKey[] = ['look', 'say', 'live', 'ask'];
export const ANSWER_MAX = 4000;

/** The heading each answer sits under on the page, which is also how it is found again. */
export function headings(role: Role): Record<AnswerKey, string> {
  return {
    look: 'What I noticed',
    say: 'In my own words',
    live: 'One thing I will do this week',
    ask: role === 'ds' ? 'What I want to ask my Guide' : 'What I want to ask when we meet',
  };
}

export const placeOf = (m: Meeting) => `John ${m.chapter}:${m.from}-${m.to}`;

/** The verse being read at a moment, or 0 before the first. */
export function verseAt(m: Meeting, version: Version, seconds: number): number {
  const at = m.at[version];
  let n = 0;
  while (n < at.length && at[n] <= seconds + 0.05) n += 1;
  return n ? m.from + n - 1 : 0;
}

// ---- The readings --------------------------------------------------------------

// Beside the Bible's books, in the cache an update leaves alone (lib/study/bible.ts).
const KEPT = 'bible-1';
const address = (m: Meeting, version: Version) => `/bible/aloud/${version}/${m.id}.mp3`;

export async function readingKept(m: Meeting, version: Version): Promise<boolean> {
  if (typeof caches === 'undefined') return false;
  return Boolean(await (await caches.open(KEPT)).match(address(m, version)).catch(() => undefined));
}

/** The whole reading, from this device if it has been heard before. */
export async function readingOf(m: Meeting, version: Version): Promise<Blob> {
  const url = address(m, version);
  const shelf = typeof caches === 'undefined' ? null : await caches.open(KEPT).catch(() => null);
  const kept = await shelf?.match(url).catch(() => undefined);
  if (kept) return kept.blob();
  const res = await fetch(url);
  // A wifi sign-in page also says 200, and is not a recording.
  if (!res.ok || !/^audio\//.test(res.headers.get('content-type') ?? '')) throw new Error('This reading is not on this device yet.');
  const copy = res.clone();
  const sound = await res.blob();
  await shelf?.put(url, copy).catch(() => { /* no room: it is still heard */ });
  return sound;
}
