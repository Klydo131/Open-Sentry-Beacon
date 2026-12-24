'use client';

// "God answered this", said by the person who asked, and by nobody else.
//
// It is offered, never asked about: a card that asked "has God answered?" would
// put that question to somebody still waiting. Nobody is told by pressing it.
// Telling the person who prayed is a second press, which puts words in the
// message box for them to finish and send. The live app and the tutorial both
// draw this.

import { useState } from 'react';
import { addToDraft, draftKey } from '@/lib/drafts';
import { openTalk } from '@/lib/talk-open';

export function GodAnswered({ onAnswered, busy = false }: { onAnswered: () => Promise<void> | void; busy?: boolean }) {
  const [saving, setSaving] = useState(false);
  return (
    <button
      type="button"
      data-god-answered
      disabled={busy || saving}
      onClick={async () => { setSaving(true); try { await onAnswered(); } finally { setSaving(false); } }}
      className="tap-sm rounded-xl bg-white px-4 text-sm font-semibold text-navy ring-1 ring-navy/15 disabled:opacity-60"
    >
      God answered this
    </button>
  );
}

export function AnsweredLine({ body, who, pairingId, me, onUndo }: {
  body: string;
  /** Whom to tell: the first name of the person who was asked to pray. */
  who?: string;
  pairingId?: string;
  me?: string;
  onUndo: () => void;
}) {
  const key = pairingId && me ? draftKey(pairingId, me) : null;
  return (
    <div className="mt-2 rounded-xl bg-green-50 px-3 py-2 ring-1 ring-green-200" data-answered>
      <p className="font-bold text-green-800">🙌 God answered this</p>
      <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1">
        {key && who && (
          <button
            type="button"
            data-tell-answered
            onClick={() => { addToDraft(key, `God answered what I asked you to pray for: “${body.trim()}”`); openTalk(pairingId); }}
            className="tap-sm rounded-xl bg-white px-4 text-sm font-semibold text-navy ring-1 ring-navy/15"
          >
            Tell {who}
          </button>
        )}
        <button type="button" onClick={onUndo} className="tap-sm text-sm font-semibold text-gray-600 underline underline-offset-2">
          Undo
        </button>
      </div>
    </div>
  );
}

/** Answered ones, folded under a count that is theirs alone: something to come back to and give thanks for. */
export function AnsweredPrayers({ count, children }: { count: number; children: React.ReactNode }) {
  if (count === 0) return null;
  return (
    <details className="mt-4 rounded-2xl ring-1 ring-navy/10" data-answered-prayers>
      <summary className="tap flex cursor-pointer items-center justify-between gap-3 px-4 py-2 font-bold text-navy">
        <span>Prayers God answered</span>
        <span className="rounded-full bg-green-100 px-3 py-0.5 text-sm font-bold text-green-800">{count}</span>
      </summary>
      <div className="space-y-2 p-3 pt-1">{children}</div>
    </details>
  );
}
