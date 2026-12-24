'use client';

// Rooms and places these two have used before (lib/used-before.ts), as a
// history: folded until asked for, and theirs to keep or delete from.

import { useEffect, useMemo, useState } from 'react';
import { ChevronGlyph } from '@/components/Glyph';
import { forgetPlaces, forgottenPlaces, remembered, type Forgotten } from '@/lib/forgotten-places';
import { usedBefore, type PastMeeting, type UsedBefore as Used } from '@/lib/used-before';

const OPEN = 'beacon-used-before-open';

/** What is offered, after what was deleted. `kept` is for the suggestions under the box. */
export function useUsedBefore(meetings: readonly PastMeeting[], mode: PastMeeting['mode'], pairingId: string) {
  const [forgotten, setForgotten] = useState<Forgotten>({});
  useEffect(() => setForgotten(forgottenPlaces()), []);
  return useMemo(() => {
    const kept = remembered(meetings, pairingId, forgotten);
    return {
      kept,
      list: usedBefore(kept, mode),
      // Nothing named is all of them, and not only the few on show: an older one
      // sliding into the gap is not what "Delete all" says.
      forget: (value?: string) => setForgotten(forgetPlaces(
        value === undefined ? kept.filter((m) => m.mode === mode).map((m) => m.location ?? '').filter((v) => v.trim()) : [value],
        meetings, pairingId,
      )),
    };
  }, [meetings, mode, pairingId, forgotten]);
}

export function UsedBefore({ list, value, onPick, onForget }: {
  list: Used[];
  value: string;
  onPick: (value: string) => void;
  onForget: (value?: string) => void;
}) {
  // Whoever leaves it open finds it open next time, from the first moment.
  const [open, setOpen] = useState(() => {
    try { return typeof window !== 'undefined' && localStorage.getItem(OPEN) === 'yes'; } catch { return false; }
  });
  if (list.length === 0) return null;
  const turn = () => {
    setOpen(!open);
    try { localStorage.setItem(OPEN, open ? 'no' : 'yes'); } catch { /* For this visit only. */ }
  };
  return (
    <div className="mb-2" data-used-before>
      <button type="button" aria-expanded={open} onClick={turn} className="tap-sm flex items-center gap-2 px-1 text-sm font-semibold text-navy">
        Used before ({list.length})
        <ChevronGlyph size={16} open={open} />
      </button>
      {open && (
        <>
          <ul className="mt-1 grid gap-2 sm:grid-cols-2">
            {list.map((u) => {
              const on = u.value === value.trim();
              return (
                <li key={u.value} className={`flex min-w-0 items-stretch rounded-xl ${on ? 'bg-navy text-white' : 'bg-white text-navy ring-1 ring-navy/15'}`}>
                  <button type="button" data-used-pick aria-pressed={on} onClick={() => onPick(u.value)} className="tap min-w-0 flex-1 rounded-xl py-2 pl-4 text-left">
                    <span className="block truncate font-bold">{u.label}</span>
                    {u.detail && <span className={`block truncate text-sm ${on ? 'text-white' : 'text-gray-600'}`}>{u.detail}</span>}
                  </button>
                  <button type="button" data-used-forget aria-label={`Delete ${u.label} from this list`} onClick={() => onForget(u.value)}
                    className="tap w-12 shrink-0 rounded-xl text-xl leading-none">
                    <span aria-hidden>×</span>
                  </button>
                </li>
              );
            })}
          </ul>
          <p className="mt-1 flex flex-wrap items-center gap-x-3 text-sm text-gray-600">
            <span>Deleting one here keeps the appointment it came from.</span>
            {list.length > 1 && (
              <button type="button" data-used-forget-all onClick={() => onForget()} className="tap-sm font-semibold text-red-700 underline underline-offset-2">
                Delete all
              </button>
            )}
          </p>
        </>
      )}
    </div>
  );
}
