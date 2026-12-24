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
// sent away to be spoken. The readings are LibriVox's, in the public domain
// (public/bible/aloud/CREDITS.txt).
//
// NOTHING IS MARKED. No score, no right answer, no count of days, and nobody
// else is told that a study was begun.

import type { Role } from '@/lib/types';

export interface Meeting {
  id: string;
  /** Who met him, as the card says it. */
  who: string;
  about: string;
  chapter: number;
  from: number;
  to: number;
  /** When each verse begins, in seconds into its reading. */
  at: number[];
  /** What to look for: about the words on the page, never a test. */
  look: string;
  /** What to put in one's own words. */
  say: string;
}

export const BOOK = 'JHN';

export const MEETINGS: Meeting[] = [
  {
    id: 'first-two', who: 'The first two', chapter: 1, from: 35, to: 42,
    about: 'They followed him, and he asked what they were looking for.',
    at: [0, 4.9, 10.4, 14.5, 26.0, 34.7, 40.2, 48.8],
    look: 'What does Jesus ask them, and what does he offer?',
    say: 'What happened to these two, and who did Andrew tell first?',
  },
  {
    id: 'nicodemus', who: 'Nicodemus', chapter: 3, from: 1, to: 17,
    about: 'A teacher who came at night with his questions.',
    at: [0, 5.7, 17.1, 25.5, 34.2, 43.0, 48.2, 51.8, 62.3, 66.9, 72.6, 81.5, 87.8, 94.6, 101.1, 106.2, 114.5],
    look: 'Which picture stays with you: birth, wind, or something lifted up?',
    say: 'What was Jesus telling Nicodemus? Say it as you would to a friend.',
  },
  {
    id: 'the-well', who: 'The woman at the well', chapter: 4, from: 5, to: 26,
    about: 'She came for water and met someone who knew her.',
    at: [0, 7.2, 15.8, 21.4, 26.1, 39.0, 50.0, 57.8, 65.9, 70.4, 81.8, 90.0, 94.1, 101.5, 110.2, 115.2, 121.9, 130.8, 137.1, 148.4, 154.6, 163.1],
    look: 'What does Jesus know about her, and how does he speak to her?',
    say: 'What is the living water? Say it in words a child would follow.',
  },
  {
    id: 'born-blind', who: 'The man born blind', chapter: 9, from: 1, to: 12,
    about: 'Everyone asked whose fault it was. Jesus did not.',
    at: [0, 4.3, 11.4, 19.9, 27.4, 31.3, 38.5, 48.3, 56.7, 64.3, 68.3, 80.6],
    look: 'What does Jesus do, and what does he ask the man to do?',
    say: 'Tell the man’s story the way he might tell it that evening.',
  },
  {
    id: 'martha-and-mary', who: 'Martha and Mary', chapter: 11, from: 20, to: 44,
    about: 'Their brother had died, and Jesus wept.',
    at: [0, 6.7, 12.7, 17.7, 21.5, 27.1, 35.1, 39.3, 47.2, 54.9, 59.0, 64.5, 75.6, 87.0, 93.9, 99.4, 100.8, 105.2, 112.7, 121.1, 132.1, 138.4, 148.4, 157.4, 164.0],
    look: 'Two sisters say the same words to Jesus. How does he answer each one?',
    say: 'What does Jesus show here about grief, and about himself?',
  },
  {
    id: 'mary-magdalene', who: 'Mary Magdalene', chapter: 20, from: 11, to: 18,
    about: 'She was weeping by the tomb until he said her name.',
    at: [0, 8.1, 15.8, 25.2, 32.1, 47.3, 55.8, 68.1],
    look: 'When does Mary know that it is Jesus?',
    say: 'What changed for Mary that morning, and what was she sent to say?',
  },
  {
    id: 'peter', who: 'Peter', chapter: 21, from: 15, to: 19,
    about: 'He had failed his friend. Breakfast was waiting.',
    at: [0, 15.3, 28.8, 49.3, 62.6],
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
export function verseAt(m: Meeting, seconds: number): number {
  let n = 0;
  while (n < m.at.length && m.at[n] <= seconds + 0.05) n += 1;
  return n ? m.from + n - 1 : 0;
}

// ---- The readings --------------------------------------------------------------

// Beside the Bible's books, in the cache an update leaves alone (lib/study/bible.ts).
const KEPT = 'bible-1';
const address = (m: Meeting) => `/bible/aloud/${m.id}.mp3`;

export async function readingKept(m: Meeting): Promise<boolean> {
  if (typeof caches === 'undefined') return false;
  return Boolean(await (await caches.open(KEPT)).match(address(m)).catch(() => undefined));
}

/** The whole reading, from this device if it has been heard before. */
export async function readingOf(m: Meeting): Promise<Blob> {
  const url = address(m);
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
