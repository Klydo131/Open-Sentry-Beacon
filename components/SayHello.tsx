'use client';

// A first sentence for a Guide, when nothing has passed between the two of them
// for a while (lib/turn-first.ts, silence). The same in the live app and the
// sample church.
//
// THE HARD PART IS THE FIRST LINE. Three in four people who left had been
// through something hard that year, and one in four "just drifted away"
// (docs/STAYING-IN-TOUCH.md). So these ask how somebody is. None of them says
// "we have missed you" or "where have you been": nobody is told they were counted.
//
// NOTHING IS SENT. A tap writes the words in the box of their conversation, for
// the Guide to change, and only the Guide presses Send.

import { useState } from 'react';
import { CallInstead, type CallExplorer } from '@/components/CallInstead';
import { beginDraft, draftKey } from '@/lib/drafts';
import { keepTouch } from '@/lib/in-touch';
import { openTalk } from '@/lib/talk-open';
import type { Turn } from '@/lib/turn-first';

const WORDS = [
  { short: 'How are you?', full: (n: string) => `Hi ${n}, you came to mind today. How have you been?` },
  { short: 'Ask to pray', full: (n: string) => `Hi ${n}, is there anything I can pray about for you this week?` },
  { short: 'Offer a hand', full: (n: string) => `Hi ${n}, how is everyone at home? If there is something I can help with, just tell me.` },
];

export function SayHello({ me, pairingId, name, why, otherId, explorer }: { me: string; pairingId: string; name: string; why: Turn | null; otherId: string; explorer: CallExplorer }) {
  const [touched, setTouched] = useState(false);
  if (touched || why?.kind !== 'silence') return null;
  const first = name.trim().split(/\s+/)[0] || name;
  return (
    <div className="mt-4 rounded-2xl bg-slate-50 p-4 ring-1 ring-navy/10" data-say-hello>
      <div className="flex items-center gap-3">
        <p className="min-w-0 flex-1 font-bold text-navy"><span aria-hidden>👋</span> {why.words}</p>
        <CallInstead otherId={otherId} name={name} pairingId={pairingId} explorer={explorer} label=""
          className="grid h-11 min-h-0 w-11 shrink-0 place-items-center rounded-full bg-white text-lg ring-1 ring-navy/20" />
      </div>
      <p className="mt-0.5 text-sm text-gray-600">Say hello to {first}? Tap one, then change it as you like.</p>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        {WORDS.map((w) => (
          <button key={w.short} type="button" className="tap-sm rounded-xl bg-white px-3 text-sm font-semibold text-navy ring-1 ring-navy/20 sm:px-4 sm:text-base"
            onClick={() => { const key = draftKey(pairingId, me); if (key) beginDraft(key, w.full(first)); openTalk(pairingId); }}>
            {w.short}
          </button>
        ))}
        {/* Phoned, or met after church. Without this the line would go on being
            wrong, and a line that is wrong is soon not read. */}
        <button type="button" className="tap-sm px-1 text-sm font-semibold text-navy underline underline-offset-4" onClick={() => { keepTouch(me, pairingId); setTouched(true); }}>
          Already in touch
        </button>
      </div>
    </div>
  );
}
