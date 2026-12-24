'use client';

// The switch for "typing" and "Last online", and the one time it is asked.
// The live app and the tutorial both draw these; what a press does is theirs.

import { useState, type ReactNode } from 'react';
import { Card } from '@/components/ui';

/** In Settings. */
export function LastOnlineCard({ shown, busy = false, onChange, children }: {
  shown: boolean;
  busy?: boolean;
  onChange: (on: boolean) => void;
  children?: ReactNode;
}) {
  return (
    <div id="last-online" data-last-online>
      <Card className="p-5">
        <h2 className="mb-1 text-xl font-bold text-navy">Typing and last online</h2>
        <label className="tap flex cursor-pointer items-start gap-3 py-2">
          <input
            type="checkbox"
            className="mt-1 h-6 w-6 shrink-0"
            checked={shown}
            disabled={busy}
            onChange={(e) => onChange(e.target.checked)}
          />
          <span className="font-semibold text-navy">Show when I am online</span>
        </label>
        <p className="text-sm leading-relaxed text-gray-600">
          Only the person you have a conversation with sees it: when you are typing, when you are
          online, and when you last were. If you turn it off, you do not see theirs either. Leaders
          never see it, and only the latest time is kept.
        </p>
        {children}
      </Card>
    </div>
  );
}

/** In a conversation, once, for somebody who gave no birthday. Two equal answers. */
export function AskToShow({ onAnswer }: { onAnswer: (on: boolean) => Promise<void> | void }) {
  const [busy, setBusy] = useState(false);
  const answer = async (on: boolean) => {
    setBusy(true);
    try { await onAnswer(on); } finally { setBusy(false); }
  };
  const button = 'tap-sm rounded-full bg-white px-4 text-sm font-semibold text-navy ring-1 ring-slate-300 disabled:opacity-60';
  return (
    <div className="flex flex-wrap items-center gap-2 border-b border-black/5 bg-slate-50 px-3 py-2" data-ask-to-show>
      <p className="min-w-[12rem] flex-1 text-sm text-slate-700">
        Show each other when you are typing or online? You can change this in Settings.
      </p>
      <span className="flex gap-2">
        <button type="button" className={button} disabled={busy} onClick={() => void answer(false)}>No</button>
        <button type="button" className={button} disabled={busy} onClick={() => void answer(true)}>Yes</button>
      </span>
    </div>
  );
}
