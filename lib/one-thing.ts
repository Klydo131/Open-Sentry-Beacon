// One thing I will do this week, told to the person you walk with, and an
// invitation to ask about it next time (docs/ONE-THING.md).
//
// THE WORDS ASK TO BE ASKED. Being asked how it went helps people do what they
// meant to; being watched does the opposite. The difference is who chose it. So
// the person who made the promise invites the question, and a Guide makes one too.
//
// NOTHING IS SENT AND NOTHING IS COUNTED. The words go in the message box, as a
// draft on this device, for their writer to change, send or delete.

import type { Meeting } from '@/lib/study/guided';
import { placeOf } from '@/lib/study/guided';
import type { Role } from '@/lib/types';

/** Somebody the reader already has a conversation with. */
export interface Companion { pairingId: string; name: string }

/** A message holds 4,000 letters; this leaves room for a few more words. */
const LONGEST = 3000;
const fit = (words: string) => { const w = words.trim(); return w.length > LONGEST ? `${w.slice(0, LONGEST).trimEnd()}…` : w; };

export const firstName = (name: string) => name.trim().split(/\s+/)[0] || name;

export function oneThing(m: Meeting, words: string, role: Role): string {
  const start = `I was reading ${placeOf(m)}. One thing I will do this week:\n${fit(words)}\n\n`;
  return role === 'ds' ? `${start}Will you ask me how it went when we meet?`
    : `${start}Ask me how it went when we meet. Is there one thing you would like to try too?`;
}

export const oneQuestion = (m: Meeting, words: string): string => `I was reading ${placeOf(m)}, and I wonder:\n${fit(words)}`;
