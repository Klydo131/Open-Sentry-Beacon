// A lesson carried into the Study Room, and a page carried out of it.
//
// Asked for on 23 December 2026: a lesson could be read and ticked, and that
// was all. Now it can be studied: one press makes a page in the reader's own
// room with the lesson at the top and open questions to answer under it. A
// Guide can go the other way, from a page they wrote to a lesson to share.
//
// CARRIED IN MEMORY AND NOWHERE ELSE. Not in the address, which is kept in the
// browser's history and can be passed on; not on the device; not in the
// database. It is taken once, by the account that packed it, and is gone.
//
// ONLY WORDS ARE CARRIED. A lesson is written by somebody else, so it goes on
// the page as plain text: nothing in it can become a picture to fetch or a
// block of its own making.

import { richParts } from '@/lib/rich-text';
import type { Role } from '@/lib/types';

export interface CarriedLesson { id: string; title: string; series: string; body: string }
export interface CarriedPage {
  title: string;
  body: string;
  /** Pictures and tables that stay in the Study Room. */
  leftBehind: number;
}

export type StudyLine = { kind: 'h2' | 'text' | 'quote' | 'todo' | 'bullet'; words: string };

// Memory, not storage: moving between rooms keeps it, and a reload, a sign-out
// or another tab does not.
let lessonHeld: { who: string; what: CarriedLesson } | null = null;
let pageHeld: { who: string; what: CarriedPage } | null = null;

export function carryLesson(who: string, what: CarriedLesson): void { lessonHeld = { who, what }; }
export function carryPage(who: string, what: CarriedPage): void { pageHeld = { who, what }; }

/** What was carried, once. Anybody else's is thrown away unread. */
export function takeLesson(who: string): CarriedLesson | null {
  const held = lessonHeld;
  lessonHeld = null;
  return held?.who === who ? held.what : null;
}
export function takePage(who: string): CarriedPage | null {
  const held = pageHeld;
  pageHeld = null;
  return held?.who === who ? held.what : null;
}

/** A line of a lesson as it reads: no asterisks, and a link followed by where it goes. */
function plain(line: string): string {
  return richParts(line)
    .map((p) => (p.href && !p.href.includes(p.text) ? `${p.text} (${p.href})` : p.text))
    .join('').trim();
}

// OPEN QUESTIONS, NOT A QUIZ. Saying a thing in your own words is what helps it
// stay, more than picking from a list. Nothing here is marked right or wrong.
const FOR_THE_READER: StudyLine[] = [
  { kind: 'h2', words: 'What stood out to me?' },
  { kind: 'text', words: '' },
  { kind: 'h2', words: 'What does it teach me about God?' },
  { kind: 'text', words: '' },
  { kind: 'h2', words: 'In my own words' },
  { kind: 'text', words: '' },
  { kind: 'h2', words: 'One thing I will do this week' },
  { kind: 'todo', words: '' },
  { kind: 'h2', words: 'What I want to ask my Guide' },
  { kind: 'bullet', words: '' },
];

const FOR_THE_ONE_TEACHING: StudyLine[] = [
  { kind: 'h2', words: 'The one thing I hope they see' },
  { kind: 'text', words: '' },
  { kind: 'h2', words: 'Questions to ask' },
  { kind: 'bullet', words: 'What stood out to you?' },
  { kind: 'bullet', words: 'What does it teach you about God?' },
  { kind: 'bullet', words: '' },
  { kind: 'h2', words: 'What they may ask me' },
  { kind: 'bullet', words: '' },
  { kind: 'h2', words: 'After we meet' },
  { kind: 'todo', words: '' },
];

/** The page a lesson becomes: the lesson first, then the questions. */
export function lessonPage(lesson: CarriedLesson, role: Role): StudyLine[] {
  const body = lesson.body.split(/\r?\n/).map((l) => l.trim()).filter(Boolean).map((l): StudyLine => {
    const point = /^[-•*]\s+(.*)$/.exec(l);
    return point ? { kind: 'bullet', words: plain(point[1]) } : { kind: 'text', words: plain(l) };
  }).filter((l) => l.words);
  return [
    ...(lesson.series ? [{ kind: 'quote' as const, words: `From the lessons: ${lesson.series}` }] : []),
    { kind: 'h2', words: 'The lesson' },
    ...body,
    ...(role === 'ds' ? FOR_THE_READER : FOR_THE_ONE_TEACHING),
  ];
}
