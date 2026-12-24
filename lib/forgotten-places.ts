'use client';

// Rooms and places somebody deleted from "Used before", on this device.
//
// The appointment they came from is kept: it is the other person's record too.
// What is written down here is a short code for the place, never the place, so
// deleting an address does not leave a copy of it behind. One used again in a
// later appointment comes back, as it would in any history.

import type { PastMeeting } from '@/lib/used-before';

const KEY = 'beacon-places-forgotten';
const MOST = 300;

/** Of these two people and this place. Not a secret: only enough to know it again. */
export function placeCode(pairingId: string, value: string): string {
  let a = 0x811c9dc5, b = 0x9dc5811c;
  for (const c of `${pairingId}|${value.trim().toLowerCase()}`) {
    const n = c.codePointAt(0) ?? 0;
    a = Math.imul(a ^ n, 0x01000193);
    b = Math.imul(b ^ n, 0x5bd1e995);
  }
  return (a >>> 0).toString(36) + (b >>> 0).toString(36);
}

/** Code, and the latest appointment that place had when it was deleted. */
export type Forgotten = Record<string, string>;

export function forgottenPlaces(): Forgotten {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(KEY) ?? '{}');
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
    return Object.fromEntries(Object.entries(raw).filter(([, at]) => typeof at === 'string')) as Forgotten;
  } catch { return {}; }
}

/** The appointments still offered from. */
export function remembered<T extends PastMeeting>(meetings: readonly T[], pairingId: string, forgotten: Forgotten): T[] {
  return meetings.filter((m) => {
    const until = forgotten[placeCode(pairingId, m.location ?? '')];
    return !until || m.startsAt > until;
  });
}

/** Delete these places from the list. Returns everything deleted so far. */
export function forgetPlaces(values: readonly string[], meetings: readonly PastMeeting[], pairingId: string): Forgotten {
  const all = forgottenPlaces();
  for (const value of values) {
    const code = placeCode(pairingId, value);
    const times = meetings.filter((m) => placeCode(pairingId, m.location ?? '') === code).map((m) => m.startsAt).sort();
    delete all[code];
    all[code] = times[times.length - 1] ?? new Date().toISOString();
  }
  const kept = Object.fromEntries(Object.entries(all).slice(-MOST));
  try { localStorage.setItem(KEY, JSON.stringify(kept)); } catch { /* Deleted for this visit only. */ }
  return kept;
}
