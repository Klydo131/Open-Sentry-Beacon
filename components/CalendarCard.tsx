'use client';

// My calendar: a person's own appointments, at the top of the side panel, so it
// is one glance away on a computer and one tap away on a phone, on every page.
//
// Asked for on 23 December 2026, as part of the side panel and not a room of its own.
// It took the place of the desk's three-line Coming up, which an Explorer
// never had. The month, then the day pressed or what is coming up, then where
// else appointments should go. The live app and the sample church hand it
// their rows (components/MyCalendar.tsx).

import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import { AddToCalendar } from '@/components/AddToCalendar';
import { CalendarChoice } from '@/components/CalendarChoice';
import { appointmentFile, calendarChoice, keepCalendarChoice, rememberOnCalendar, type Appointment, type CalendarChoice as Choice } from '@/lib/appointment-calendar';
import { APP_NAME } from '@/lib/brand';
import { hasLink, joinLabel, joinUrl, placeLabel, placeUrl, wordsBesideLink } from '@/lib/live/meeting-link';
import { dayKeyOf, monthGrid } from '@/lib/month-grid';
import { onOpenCalendar } from '@/lib/open-calendar';
import { downloadBlob } from '@/lib/pdf';
import type { MeetingStatus } from '@/lib/live/data';
import type { RoomTheme } from '@/lib/room-theme';

export interface CalendarRow extends Appointment {
  status: MeetingStatus;
  withName: string;
  /** Where this appointment is arranged and changed. */
  href: string;
}

/** How many months back the live app asks for, and so how far back the arrow goes. */
export const MONTHS_BACK = 3;
const HOUR = 3_600_000;
const WEEK = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function CalendarCard({ rows, email, error, theme, plan, inkOn }: {
  rows: CalendarRow[] | null;
  email?: string | null;
  error?: string;
  theme: RoomTheme;
  /** Where this person arranges an appointment, if they do. */
  plan?: string;
  inkOn: (colour: string) => string;
}) {
  // The device's clock, so nothing is drawn until the browser has it.
  const [today, setToday] = useState<Date | null>(null);
  const [away, setAway] = useState(0);
  const [day, setDay] = useState<string | null>(null);
  const [choice, setChoice] = useState<Choice>({ device: false, google: false });
  const card = useRef<HTMLElement>(null);
  useEffect(() => {
    setToday(new Date());
    setChoice(calendarChoice() ?? { device: false, google: false });
    // A tablet left on past midnight should not go on ringing yesterday.
    const t = setInterval(() => setToday(new Date()), 60_000);
    return () => clearInterval(t);
  }, []);
  useEffect(() => onOpenCalendar(() => {
    card.current?.scrollIntoView({ block: 'nearest' });
    card.current?.focus({ preventScroll: true });
  }), []);

  const byDay = useMemo(() => {
    const out = new Map<string, CalendarRow[]>();
    for (const r of [...(rows ?? [])].sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime())) {
      const key = dayKeyOf(new Date(r.startsAt));
      out.set(key, [...(out.get(key) ?? []), r]);
    }
    return out;
  }, [rows]);

  const box = { backgroundColor: theme.panel, border: `1px solid ${theme.line}` };
  if (!today) return <section ref={card} className="h-96 rounded-2xl p-4" style={box} aria-label="My calendar" />;

  const now = today.getTime();
  const month = new Date(today.getFullYear(), today.getMonth() + away, 1);
  const ahead = [...byDay.values()].flat().filter((r) => r.status !== 'done' && r.status !== 'missed' && new Date(r.startsAt).getTime() > now - HOUR);
  const agreed = ahead.filter((r) => r.status === 'confirmed');
  const shown = day ? byDay.get(day) ?? [] : ahead.slice(0, 3);
  const long = (key: string) => new Date(`${key}T12:00:00`).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' });
  const go = (to: number) => { setAway(to); setDay(null); };
  const step = 'grid h-10 w-10 place-items-center rounded-lg text-lg font-bold disabled:opacity-40';
  const line = { color: theme.ink, border: `1px solid ${theme.line}` };

  return (
    <section ref={card} tabIndex={-1} aria-label="My calendar" data-calendar-card className="rounded-2xl p-4 outline-none" style={box}>
      <div className="flex items-center gap-1.5">
        <h2 className="min-w-0 flex-1 text-base font-extrabold leading-tight" style={{ color: theme.ink }} aria-live="polite">
          {month.toLocaleDateString(undefined, { month: 'long' })} <span className="font-semibold" style={{ color: theme.inkSoft }}>{month.getFullYear()}</span>
        </h2>
        <button type="button" className={step} style={line} aria-label="The month before" disabled={away <= -MONTHS_BACK} onClick={() => go(away - 1)}>{'\u2039'}</button>
        <button type="button" className={step} style={line} aria-label="The month after" onClick={() => go(away + 1)}>{'\u203a'}</button>
      </div>

      <div className="mt-2 grid grid-cols-7 text-center" aria-hidden>
        {WEEK.map((w) => <span key={w} className="text-[11px] font-bold" style={{ color: theme.inkSoft }}>{w}</span>)}
      </div>
      <div className="mt-1 grid grid-cols-7 gap-0.5" data-month>
        {monthGrid(month.getFullYear(), month.getMonth()).map((d) => {
          const key = dayKeyOf(d);
          // A day another month owns is left blank: the arrows are for that.
          if (d.getMonth() !== month.getMonth()) return <span key={key} />;
          const n = (byDay.get(key) ?? []).filter((r) => r.status !== 'cancelled' && r.status !== 'declined').length;
          const picked = key === day;
          const isToday = key === dayKeyOf(today);
          return (
            <button key={key} type="button" aria-pressed={picked} aria-current={isToday ? 'date' : undefined}
              aria-label={`${long(key)}, ${n === 0 ? 'nothing' : n === 1 ? '1 appointment' : `${n} appointments`}`}
              onClick={() => setDay(picked ? null : key)}
              className={`flex h-10 flex-col items-center justify-center rounded-lg text-sm ${n > 0 || isToday ? 'font-extrabold' : ''}`}
              style={{
                backgroundColor: picked ? theme.accent : 'transparent',
                color: picked ? inkOn(theme.accent) : n > 0 || isToday ? theme.ink : theme.inkSoft,
                border: `2px solid ${isToday ? theme.accent : 'transparent'}`,
              }}>
              {d.getDate()}
              <span aria-hidden className="flex h-1.5 gap-0.5">
                {Array.from({ length: Math.min(n, 3) }, (_, i) => (
                  <span key={i} className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: picked ? inkOn(theme.accent) : theme.accent }} />
                ))}
              </span>
            </button>
          );
        })}
      </div>

      <div className="mt-3 flex items-baseline justify-between gap-2">
        <h3 className="text-sm font-bold" style={{ color: theme.ink }}>{day ? new Date(`${day}T12:00:00`).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'long' }) : 'Coming up'}</h3>
        {(day || away !== 0) && (
          <button type="button" onClick={() => go(0)} className="shrink-0 py-2 text-xs font-semibold underline underline-offset-2" style={{ color: theme.ink }}>
            Back to today
          </button>
        )}
      </div>
      {error && <p role="alert" className="mt-1 text-sm" style={{ color: theme.ink }}>{error}</p>}
      {rows === null && !error && <p className="mt-1 text-sm" style={{ color: theme.inkSoft }}>Loading</p>}
      {rows !== null && shown.length === 0 && (
        <p className="mt-1 text-sm" style={{ color: theme.inkSoft }}>{day ? 'Nothing on this day.' : 'Nothing arranged. Your appointments show here by themselves.'}</p>
      )}
      <ul className="mt-2 space-y-2">
        {shown.map((r) => <Row key={r.id} row={r} now={now} email={email} />)}
      </ul>
      {!day && ahead.length > shown.length && (
        <p className="mt-2 text-xs" style={{ color: theme.inkSoft }}>And {ahead.length - shown.length} more. Press a marked day to see it.</p>
      )}
      {plan && (
        <Link href={plan} className="mt-2 flex h-11 items-center justify-center rounded-xl bg-navy text-sm font-bold text-white">
          Plan a time together
        </Link>
      )}

      <details className="mt-2" data-calendar-where onToggle={() => setChoice(calendarChoice() ?? { device: false, google: false })}>
        <summary className="cursor-pointer py-2 text-sm font-semibold" style={{ color: theme.ink }}>Save them somewhere else too</summary>
        <div className="mt-1 rounded-xl bg-white p-3 ring-1 ring-navy/15">
          <CalendarChoice value={choice} email={email} onChange={(next) => { setChoice(next); keepCalendarChoice(next); }} />
          <p className="mt-2 text-xs text-gray-600">
            Then <strong>Add to calendar</strong> on an appointment is one press. Another calendar does not follow a later
            change, so check here first. Names and notes stay in this app.
          </p>
          {agreed.length > 1 && (
            <button type="button" data-add-all
              onClick={() => { downloadBlob(appointmentFile(agreed, APP_NAME), 'appointments.ics'); rememberOnCalendar(agreed.map((r) => r.id)); }}
              className="mt-2 h-11 w-full rounded-xl bg-navy px-3 text-sm font-bold text-white">
              Save all {agreed.length} to this device
            </button>
          )}
        </div>
      </details>
    </section>
  );
}

function Row({ row: r, now, email }: { row: CalendarRow; now: number; email?: string | null }) {
  const at = new Date(r.startsAt);
  const ahead = at.getTime() > now - HOUR;
  const on = ahead && (r.status === 'proposed' || r.status === 'confirmed');
  const said = r.status === 'cancelled' ? 'Called off' : r.status === 'declined' ? 'Not this time' : r.status === 'done' ? 'You met' : r.status === 'missed' ? 'You did not meet'
    : r.status === 'proposed' && ahead ? 'Waiting for an answer' : '';
  const link = on ? joinUrl(r.mode, r.location) ?? placeUrl(r.mode, r.location) : null;
  const where = hasLink(r.location) ? wordsBesideLink(r.location) : r.location;
  return (
    <li className="rounded-xl bg-white p-3 ring-1 ring-navy/15" data-calendar-row={r.status}>
      <p className="text-xs font-bold text-gray-600">
        {at.toLocaleString(undefined, { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}
      </p>
      <Link href={r.href} className="block py-0.5 text-sm font-bold text-navy underline underline-offset-2">
        {r.title || 'A time together'}{r.withName ? `, with ${r.withName}` : ''}
      </Link>
      <p className="break-words text-xs text-gray-600">{r.mode === 'online' ? 'Online' : 'In person'}{where ? `: ${where}` : ''}</p>
      {said && <p className="mt-1 text-xs font-bold text-navy">{said}</p>}
      {link && (
        <a href={link} target="_blank" rel="noopener noreferrer" data-meeting-join
          className="mt-2 inline-flex h-10 items-center rounded-xl bg-navy px-4 text-sm font-bold text-white">
          {r.mode === 'online' ? joinLabel(link) : placeLabel(link)}
        </a>
      )}
      {(r.status === 'confirmed' || r.status === 'cancelled') && ahead && <AddToCalendar on={on} appointment={r} email={email} here />}
    </li>
  );
}
