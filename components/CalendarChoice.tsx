'use client';

// "Where should your appointments go?" This app always has them; a phone's own
// calendar and Google Calendar are ticks, so it can be either, both or neither.

import { isGoogleMail, type CalendarChoice as Choice } from '@/lib/appointment-calendar';

export function CalendarChoice({ value, onChange, email }: { value: Choice; onChange: (next: Choice) => void; email?: string | null }) {
  const row = 'flex min-h-[48px] items-center gap-3 rounded-xl bg-white px-3 py-2 text-navy ring-1 ring-navy/15';
  const box = 'h-6 w-6 shrink-0 accent-teal-700';
  return (
    <fieldset data-calendar-choice>
      <legend className="mb-2 font-bold text-navy">Where should your appointments go?</legend>
      <div className="grid gap-2">
        <label className={row}>
          <input type="checkbox" className={box} checked disabled readOnly />
          <span className="min-w-0"><span className="block font-semibold">My calendar, in this app</span><span className="block text-sm text-gray-600">Always here, by itself</span></span>
        </label>
        <label className={`${row} cursor-pointer`}>
          <input type="checkbox" className={box} checked={value.device} onChange={(e) => onChange({ ...value, device: e.target.checked })} />
          <span className="min-w-0"><span className="block font-semibold">This phone or computer</span><span className="block text-sm text-gray-600">A small file to open, with reminders</span></span>
        </label>
        <label className={`${row} cursor-pointer`}>
          <input type="checkbox" className={box} checked={value.google} onChange={(e) => onChange({ ...value, google: e.target.checked })} />
          <span className="min-w-0"><span className="block font-semibold">Google Calendar</span><span className="block break-words text-sm text-gray-600">{isGoogleMail(email) ? email : 'Opens ready for you to save'}</span></span>
        </label>
      </div>
    </fieldset>
  );
}
