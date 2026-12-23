'use client';

// Rooms and places these two have used before (lib/used-before.ts).

import type { UsedBefore as Used } from '@/lib/used-before';

export function UsedBefore({ list, value, onPick }: { list: Used[]; value: string; onPick: (value: string) => void }) {
  if (list.length === 0) return null;
  return (
    <div className="mb-2" data-used-before>
      <p className="mb-1.5 text-sm font-semibold text-gray-600">Used before</p>
      <div className="grid gap-2 sm:grid-cols-2">
        {list.map((u) => {
          const on = u.value === value.trim();
          return (
            <button key={u.value} type="button" aria-pressed={on} onClick={() => onPick(u.value)}
              className={`tap min-w-0 rounded-xl px-4 py-2 text-left ${on ? 'bg-navy text-white' : 'bg-white text-navy ring-1 ring-navy/15'}`}>
              <span className="block truncate font-bold">{u.label}</span>
              {u.detail && <span className={`block truncate text-sm ${on ? 'text-white' : 'text-gray-600'}`}>{u.detail}</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
}
