'use client';

// "Add to calendar" on an agreed appointment, the same in the live app and the
// sample church. The first time it asks where (components/CalendarChoice.tsx);
// after that, one press does what the person chose.

import { useEffect, useState } from 'react';
import { CalendarChoice } from '@/components/CalendarChoice';
import {
  appointmentFile, appointmentGoogleLink, calendarChoice, keepCalendarChoice, onMyCalendar, rememberOnCalendar,
  type Appointment, type CalendarChoice as Choice,
} from '@/lib/appointment-calendar';
import { openCalendar } from '@/lib/open-calendar';
import { APP_NAME } from '@/lib/brand';
import { downloadBlob } from '@/lib/pdf';

export function AddToCalendar({ appointment, on, email, here = false }: {
  appointment: Appointment;
  /** Agreed and still on. When it is not, this only says it may still be on their calendar. */
  on: boolean;
  email?: string | null;
  /** Drawn in the calendar itself, so there is nothing to open. */
  here?: boolean;
}) {
  const [asking, setAsking] = useState(false);
  const [added, setAdded] = useState(false);
  const [choice, setChoice] = useState<Choice | null>(null);
  const [draft, setDraft] = useState<Choice>({ device: true, google: false });
  useEffect(() => { setAdded(onMyCalendar().has(appointment.id)); setChoice(calendarChoice()); }, [appointment.id]);

  if (!on) {
    return added ? <p className="mt-2 text-sm font-semibold text-navy" data-calendar-stale>You put this on your calendar. Take it off there too.</p> : null;
  }

  const add = (to: Choice) => {
    if (!to.device && !to.google) return;
    // The file first: opening another page may put this one behind it.
    if (to.device) downloadBlob(appointmentFile([appointment], APP_NAME), 'appointment.ics');
    const google = appointmentGoogleLink(appointment, email);
    if (to.google) window.open(google, '_blank', 'noopener,noreferrer');
    rememberOnCalendar([appointment.id]);
    setAdded(true);
  };
  const ask = () => { setDraft(calendarChoice() ?? { device: true, google: false }); setAsking(!asking); };
  // Another card on the screen may have been asked since this one was drawn.
  const press = () => { const now = calendarChoice(); setChoice(now); if (now && (now.device || now.google)) add(now); else ask(); };
  const appOnly = choice !== null && !choice.device && !choice.google;

  return (
    <div className="mt-2" data-add-to-calendar>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        {appOnly ? (
          !here && <button type="button" onClick={openCalendar} className="tap-sm rounded-xl bg-white px-4 text-sm font-semibold text-navy ring-1 ring-navy/15">See my calendar</button>
        ) : (
          <button type="button" aria-expanded={choice ? undefined : asking} onClick={press}
            className="tap-sm rounded-xl bg-white px-4 text-sm font-semibold text-navy ring-1 ring-navy/15">
            {added ? 'Added. Add again' : 'Add to calendar'}
          </button>
        )}
        {choice && (
          <button type="button" aria-expanded={asking} onClick={ask} className="tap-sm text-sm font-semibold text-gray-600 underline underline-offset-2">
            Choose where
          </button>
        )}
      </div>
      {asking && (
        <div className="mt-2 max-w-md">
          <CalendarChoice value={draft} onChange={setDraft} email={email} />
          <button type="button" className="tap mt-2 rounded-xl bg-navy px-5 font-bold text-white"
            onClick={() => { keepCalendarChoice(draft); setChoice(draft); setAsking(false); add(draft); }}>
            {draft.device || draft.google ? 'Remember, and add it' : 'Keep it in this app only'}
          </button>
          <p className="mt-2 text-sm text-gray-600">Names and notes stay in this app, because calendars are often shared.</p>
        </div>
      )}
    </div>
  );
}
