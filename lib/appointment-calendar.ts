// One appointment on somebody's own calendar.
//
// Asked for on 23 December 2026. Two ways, the same two as a night of meetings
// (lib/calendar.ts): a calendar file, made on the device and sent nowhere, and
// a Google Calendar page with it filled in, for the person to save.
//
//   THE EXACT MOMENT, unlike a church program. Two people may be in different
//   countries, so the time is written in UTC and each calendar shows its own.
//   TWO REMINDERS, a day and an hour before, in the file. Reviews of clinics'
//   reminders found more than one works better than one.
//   NO NAME AND NO NOTE. Calendars are shared with families and employers, and
//   who somebody meets with about faith is theirs to tell. The title is what
//   the two of them wrote.

import { fold, icsText, ICS_MIME } from '@/lib/calendar';
import { hasLink, joinUrl, placeUrl, wordsBesideLink } from '@/lib/live/meeting-link';
import type { MeetingMode } from '@/lib/live/data';

export interface Appointment { id: string; title: string | null; startsAt: string; mode: MeetingMode; location: string | null | undefined }

const HOUR = 3_600_000;
const utc = (ms: number) => new Date(ms).toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');

function parts(a: Appointment) {
  const start = new Date(a.startsAt).getTime();
  const words = hasLink(a.location) ? wordsBesideLink(a.location) : (a.location ?? '').trim();
  const link = a.mode === 'online' ? joinUrl('online', a.location) : placeUrl('in_person', a.location);
  return {
    title: a.title?.trim() || 'A time together',
    start: utc(start),
    end: utc(start + HOUR),
    where: a.mode === 'online' ? link ?? words : words || link || '',
    more: [a.mode === 'online' ? 'Online' : 'In person', words, link].filter(Boolean).join('\n'),
  };
}

export function appointmentFile(a: Appointment, app: string, now = Date.now()): Blob {
  const e = parts(a);
  const alarm = (before: string) => ['BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${icsText(e.title)}`, `TRIGGER:-${before}`, 'END:VALARM'];
  const lines = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', `PRODID:-//${icsText(app)}//Appointments//EN`, 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:appointment-${a.id}`,
    `DTSTAMP:${utc(now)}`, `DTSTART:${e.start}`, `DTEND:${e.end}`,
    `SUMMARY:${icsText(e.title)}`,
    ...(e.where ? [`LOCATION:${icsText(e.where)}`] : []),
    `DESCRIPTION:${icsText(e.more)}`,
    ...alarm('P1D'), ...alarm('PT1H'),
    'END:VEVENT', 'END:VCALENDAR',
  ];
  return new Blob([`${lines.map(fold).join('\r\n')}\r\n`], { type: ICS_MIME });
}

/** `email`: the person's own, so somebody signed in to several accounts gets the right calendar. */
export function appointmentGoogleLink(a: Appointment, email?: string | null): string {
  const e = parts(a);
  const q = new URLSearchParams({ action: 'TEMPLATE', text: e.title, dates: `${e.start}/${e.end}`, details: e.more });
  if (e.where) q.set('location', e.where);
  if (isGoogleMail(email)) q.set('authuser', email as string);
  return `https://calendar.google.com/calendar/render?${q.toString()}`;
}

export const isGoogleMail = (email: string | null | undefined) => /@(gmail|googlemail)\.com$/i.test(email ?? '');

// WHICH ONES THIS DEVICE PUT ON A CALENDAR, so that when one is called off the
// person can be told it is still there. The app cannot take it off for them.
const KEY = 'beacon-on-my-calendar';

export function onMyCalendar(): Set<string> {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return new Set(Array.isArray(raw) ? raw.filter((x): x is string => typeof x === 'string') : []);
  } catch { return new Set(); }
}

export function rememberOnCalendar(id: string): void {
  try { localStorage.setItem(KEY, JSON.stringify([...onMyCalendar().add(id)].slice(-200))); } catch { /* this visit only */ }
}
