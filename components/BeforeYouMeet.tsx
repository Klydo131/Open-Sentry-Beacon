'use client';

// The one line on an Explorer's page that opens "Before you meet"
// (lib/before-you-meet.ts). What is inside is fetched when it is opened, by
// each half of the app from its own store.

import { useEffect, useState, type ReactNode } from 'react';

/** The way in from the Guide's list, already open. */
export const MEET = '?meet=1';

export function BeforeYouMeet({ name, children }: { name: string; children: (close: () => void) => ReactNode }) {
  const [open, setOpen] = useState(false);
  useEffect(() => { if (window.location.search === MEET) setOpen(true); }, []);
  const first = name.trim().split(/\s+/)[0] || name;
  return (
    <div className="mt-4 rounded-2xl bg-slate-50 ring-1 ring-navy/10" data-before-you-meet>
      <button type="button" aria-expanded={open} onClick={() => setOpen((was) => !was)}
        className="tap flex w-full items-center gap-2 rounded-2xl px-3 py-2 text-left sm:gap-3 sm:px-4">
        <span aria-hidden className="text-xl">🕊️</span>
        <span className="min-w-0 flex-1">
          <span className="block font-bold text-navy">Before you meet {first}</span>
          <span className="block text-sm text-gray-600">Only you see this.</span>
        </span>
        <span aria-hidden className={`text-navy transition-transform motion-reduce:transition-none ${open ? 'rotate-180' : ''}`}>▾</span>
      </button>
      {open && <div className="fold-in border-t border-navy/10 p-2 sm:p-4">{children(() => setOpen(false))}</div>}
    </div>
  );
}
