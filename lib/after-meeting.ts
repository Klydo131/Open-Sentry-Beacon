// What comes after a time together: "Did you meet?", then "Same time next week?"
//
// ---------------------------------------------------------------------------
// MEETING AGAIN IS THE HARD PART (23 December 2026). People who keep meeting
// are the ones who keep walking together, and the moment somebody says "we
// met" is the moment the next one is easiest to agree. Until now the question
// was folded away inside the Appointment record, and nothing was asked after.
//
//   NOTHING IS SENT FOR ANYBODY. The offer fills the form in. A person looks at
//   it, changes what they like and presses the button, and the other person
//   still says yes or no.
//   IT GOES QUIET. Once something is arranged, or after three weeks, the offer
//   is gone. It is never a reproach.
//
// Both halves of the app use this one file (components/AfterMeeting.tsx).
// ---------------------------------------------------------------------------

import type { RecordInput } from '@/lib/meeting-record';

const HOUR = 3_600_000;
const STILL_FRESH = 21 * 24 * HOUR;

export type After =
  /** Agreed, its time has passed, and nobody has said how it went. */
  | { ask: 'did-you-meet'; meeting: RecordInput }
  /** They met, and nothing is arranged. `at` is the same weekday and time, next. */
  | { ask: 'next-time'; meeting: RecordInput; at: Date };

/** The same weekday and clock time, a week on, or as many weeks as it takes to be ahead. */
export function sameTimeNext(iso: string, now: number): Date {
  const at = new Date(iso);
  // By the calendar and not by adding hours, so ten o'clock stays ten o'clock
  // where the clocks change.
  do at.setDate(at.getDate() + 7); while (at.getTime() <= now + 12 * HOUR);
  return at;
}

export function afterMeeting(meetings: readonly RecordInput[], now: number): After | null {
  const time = (m: RecordInput) => new Date(m.startsAt).getTime();
  const past = meetings
    .filter((m) => time(m) <= now - HOUR && time(m) > now - STILL_FRESH)
    .sort((a, b) => time(b) - time(a));
  const open = past.find((m) => m.status === 'confirmed');
  if (open) return { ask: 'did-you-meet', meeting: open };
  if (meetings.some((m) => time(m) > now - HOUR && (m.status === 'proposed' || m.status === 'confirmed'))) return null;
  const met = past.find((m) => m.status === 'done');
  return met ? { ask: 'next-time', meeting: met, at: sameTimeNext(met.startsAt, now) } : null;
}
