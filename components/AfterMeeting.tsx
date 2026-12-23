'use client';

// "Did you meet?", then "Same time next week?" (lib/after-meeting.ts), the same
// for a Guide and an Explorer, in the live app and the sample church.

import { useMemo } from 'react';
import { afterMeeting } from '@/lib/after-meeting';
import type { RecordInput } from '@/lib/meeting-record';

const on = (d: Date) => d.toLocaleString(undefined, { weekday: 'long', day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' });

export function AfterMeeting({ meetings, onMark, onAgain, busy = false }: {
  meetings: RecordInput[];
  onMark: (id: string, how: 'done' | 'missed') => void;
  /** Fill the form in with this one, at this time. Nothing is sent. */
  onAgain: (id: string, at: Date) => void;
  busy?: boolean;
}) {
  const after = useMemo(() => afterMeeting(meetings, Date.now()), [meetings]);
  if (!after) return null;
  const asks = after.ask === 'did-you-meet';
  return (
    <div className="mt-5 flex flex-wrap items-center gap-3 rounded-2xl bg-slate-50 p-4 ring-1 ring-navy/10" data-after-meeting={after.ask}>
      <div className="min-w-[13rem] flex-1">
        <p className="font-bold text-navy">{asks ? 'Did you meet?' : 'Same time next week?'}</p>
        <p className="mt-0.5 break-words text-sm text-gray-600">
          {asks ? `${after.meeting.title || 'A time together'}, ${on(new Date(after.meeting.startsAt))}` : on(after.at)}
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        {asks ? (
          <>
            <button type="button" disabled={busy} onClick={() => onMark(after.meeting.id, 'done')} className="tap rounded-xl bg-navy px-5 font-bold text-white disabled:opacity-40">Yes, we met</button>
            <button type="button" disabled={busy} onClick={() => onMark(after.meeting.id, 'missed')} className="tap rounded-xl bg-white px-4 font-semibold text-navy ring-1 ring-navy/15 disabled:opacity-40">It did not happen</button>
          </>
        ) : (
          <button type="button" disabled={busy} onClick={() => onAgain(after.meeting.id, after.at)} className="tap rounded-xl bg-navy px-5 font-bold text-white disabled:opacity-40">Fill it in for me</button>
        )}
      </div>
    </div>
  );
}
