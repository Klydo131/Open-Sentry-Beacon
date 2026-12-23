// The rooms and places two people have met in before, to tap and not to type.
//
// Asked for on 23 December 2026. They were offered already, but only inside the
// browser's own suggestion list, which most phones hide until somebody types.
//
// ONLY WHAT THESE TWO USED TOGETHER. A Guide's room for one person is never
// offered for another: two people sent the same call link can walk in on each
// other, and a place may be somebody's home.

import { hasLink, joinLabel, joinUrl, wordsBesideLink } from '@/lib/live/meeting-link';
import type { MeetingMode } from '@/lib/live/data';

export interface PastMeeting { title: string | null; startsAt: string; mode: MeetingMode; location: string | null | undefined }
export interface UsedBefore { value: string; label: string; detail: string }

const MOST = 4;

export function usedBefore(meetings: readonly PastMeeting[], mode: MeetingMode): UsedBefore[] {
  const out = new Map<string, UsedBefore>();
  for (const m of [...meetings].sort((a, b) => b.startsAt.localeCompare(a.startsAt))) {
    const value = (m.location ?? '').trim();
    const key = value.toLowerCase();
    if (m.mode !== mode || !value || out.has(key)) continue;
    out.set(key, mode === 'online' ? online(value, m) : inPerson(value));
    if (out.size === MOST) break;
  }
  return [...out.values()];
}

function online(value: string, m: PastMeeting): UsedBefore {
  const link = joinUrl('online', value);
  const day = new Date(m.startsAt).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
  const from = m.title ? `${m.title}, ${day}` : day;
  if (!link) return { value, label: value, detail: from };
  const named = joinLabel(link).replace(/^Join (the |on )?/, '');
  return { value, label: named === 'call' ? new URL(link).hostname.replace(/^www\./, '') : named, detail: from };
}

function inPerson(value: string): UsedBefore {
  const words = hasLink(value) ? wordsBesideLink(value) || 'Pinned place' : value;
  const [label, ...rest] = words.split(', ');
  return { value, label, detail: rest.join(', ') };
}
