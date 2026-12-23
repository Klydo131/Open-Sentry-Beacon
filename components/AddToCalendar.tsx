'use client';

// "Add to calendar" on an agreed appointment (lib/appointment-calendar.ts), the
// same in the live app and the sample church.

import { useEffect, useState } from 'react';
import { appointmentFile, appointmentGoogleLink, isGoogleMail, onMyCalendar, rememberOnCalendar, type Appointment } from '@/lib/appointment-calendar';
import { APP_NAME } from '@/lib/brand';
import { downloadBlob } from '@/lib/pdf';

export function AddToCalendar({ appointment, on, email }: {
  appointment: Appointment;
  /** Agreed and still on. When it is not, this only says it may still be on their calendar. */
  on: boolean;
  email?: string | null;
}) {
  const [open, setOpen] = useState(false);
  const [added, setAdded] = useState(false);
  useEffect(() => setAdded(onMyCalendar().has(appointment.id)), [appointment.id]);
  const done = () => { rememberOnCalendar(appointment.id); setAdded(true); };

  if (!on) {
    return added ? <p className="mt-2 text-sm font-semibold text-navy" data-calendar-stale>You put this on your calendar. Take it off there too.</p> : null;
  }
  const choice = 'tap inline-flex items-center justify-center rounded-xl bg-white px-4 py-2 text-center font-semibold text-navy ring-1 ring-navy/15';
  return (
    <div className="mt-2" data-add-to-calendar>
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)}
        className="tap-sm rounded-xl bg-white px-4 text-sm font-semibold text-navy ring-1 ring-navy/15">
        {added ? 'On your calendar' : 'Add to calendar'}
      </button>
      {open && (
        <div className="mt-2">
          <div className="grid gap-2 sm:grid-cols-2">
            <button type="button" className={choice}
              onClick={() => { downloadBlob(appointmentFile(appointment, APP_NAME), 'appointment.ics'); done(); }}>
              This phone or computer
            </button>
            <a className={choice} href={appointmentGoogleLink(appointment, email)} target="_blank" rel="noopener noreferrer" onClick={done}>
              Google Calendar
            </a>
          </div>
          <p className="mt-2 break-words text-sm text-gray-600">
            The first saves a small file. Open it and your calendar adds it, with a reminder a day and an hour before.
            {isGoogleMail(email) && ` Google Calendar opens for ${email}.`}
            {' '}Names and notes are left out, because calendars are often shared.
          </p>
        </div>
      )}
    </div>
  );
}
