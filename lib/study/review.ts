// Review: what somebody wants to remember, brought back a few days later.
//
// ---------------------------------------------------------------------------
// WHY (23 December 2026). The room was good at writing things down and did
// nothing to help anybody keep them. Of the ways to study that have been tested,
// two stand above the rest: trying to remember before looking, and doing it
// again after some days (docs/STUDY-RESEARCH.md). So a verse or a question is
// put away here and comes back after 1, 3, 7, 14, 30, 60 and 120 days.
//
// NO SCORES, NO STREAKS, NOTHING OVERDUE. A person who was away for a month
// finds a few cards ready and no word about the month. At most TODAY_MAX are
// brought out at once, and the rest wait.
//
// A CARD IS THE PERSON'S OWN, like a page: it is kept in the room's own
// document (lib/study/workspace.ts), so it syncs, works with no signal and is
// covered by the same owner-only rules. Nobody else can see one.
// ---------------------------------------------------------------------------

import { dayKey } from '@/lib/study/shelf';

export type ReviewCard = {
  id: string;
  kind: 'verse' | 'question';
  /** The place ("John 3:16 (WEB)"), or the question. */
  front: string;
  /** The verse's words, or the answer. */
  back: string;
  /** How many times it has been remembered in a row, as a place in WAITS. */
  step: number;
  /** The day it is ready again, `YYYY-MM-DD` where the person is. */
  due: string;
  made: number;
};

export type Remembered = 'not-yet' | 'almost' | 'yes';

/** Days until a card comes back, by step. */
export const WAITS = [1, 3, 7, 14, 30, 60, 120] as const;
export const TODAY_MAX = 10;
export const FRONT_MAX = 300;
export const BACK_MAX = 1500;
export const CARDS_MAX = 500;

/** The day `days` after a day key, counted on the calendar and not in hours. */
export function dayAfter(key: string, days: number): string {
  const [y, m, d] = key.split('-').map(Number);
  return dayKey(new Date(y, m - 1, d + days));
}

/** Read back from the room, which another version of the app may have written. */
export function asCard(raw: unknown): ReviewCard | null {
  const c = raw as Partial<ReviewCard> | null;
  if (!c || typeof c !== 'object') return null;
  if (typeof c.id !== 'string' || !c.id || typeof c.front !== 'string' || typeof c.back !== 'string') return null;
  if (typeof c.due !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(c.due)) return null;
  const step = Number.isInteger(c.step) ? Math.min(Math.max(c.step!, 0), WAITS.length - 1) : 0;
  return {
    id: c.id,
    kind: c.kind === 'verse' ? 'verse' : 'question',
    front: c.front,
    back: c.back,
    step,
    due: c.due,
    made: typeof c.made === 'number' ? c.made : 0,
  };
}

const tidy = (s: string, max: number) => s.replace(/[ \t]+/g, ' ').trim().slice(0, max).trim();

/** A new card, ready tomorrow. Null when either side is empty. */
export function newCard(id: string, kind: ReviewCard['kind'], front: string, back: string, now = Date.now()): ReviewCard | null {
  const [f, b] = [tidy(front, FRONT_MAX), tidy(back, BACK_MAX)];
  if (!f || !b) return null;
  return { id, kind, front: f, back: b, step: 0, due: dayAfter(dayKey(now), WAITS[0]), made: now };
}

/** The step a card goes to, and so how long it waits. */
function stepAfter(card: ReviewCard, how: Remembered): number {
  if (how === 'not-yet') return 0;
  return how === 'yes' ? Math.min(card.step + 1, WAITS.length - 1) : card.step;
}

export const waitAfter = (card: ReviewCard, how: Remembered): number => WAITS[stepAfter(card, how)];

/** The same card after somebody tried to remember it. Counted from today, not from the day it was due. */
export function afterReview(card: ReviewCard, how: Remembered, today = dayKey()): ReviewCard {
  const step = stepAfter(card, how);
  return { ...card, step, due: dayAfter(today, WAITS[step]) };
}

/** Everything ready, the longest waiting first. */
export function readyOn(cards: ReviewCard[], today = dayKey()): ReviewCard[] {
  return cards.filter((c) => c.due <= today)
    .sort((a, b) => a.due.localeCompare(b.due) || a.made - b.made || a.id.localeCompare(b.id));
}

/** The next day something is ready after today, or empty. */
export function nextDay(cards: ReviewCard[], today = dayKey()): string {
  return cards.map((c) => c.due).filter((d) => d > today).sort()[0] ?? '';
}

/** How long that is, as somebody would say it. */
export function inDays(n: number): string {
  if (n === 1) return 'tomorrow';
  if (n >= 30) return n < 60 ? 'in a month' : `in ${Math.round(n / 30)} months`;
  if (n % 7 === 0) return n === 7 ? 'in a week' : `in ${n / 7} weeks`;
  return `in ${n} days`;
}

/** A day as somebody would say it: today, tomorrow, Friday, 14 January. */
export function sayDay(key: string, today = dayKey()): string {
  if (key <= today) return 'today';
  if (key === dayAfter(today, 1)) return 'tomorrow';
  const [y, m, d] = key.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  return key < dayAfter(today, 7)
    ? `on ${date.toLocaleDateString(undefined, { weekday: 'long' })}`
    : `on ${date.toLocaleDateString(undefined, { day: 'numeric', month: 'long' })}`;
}
