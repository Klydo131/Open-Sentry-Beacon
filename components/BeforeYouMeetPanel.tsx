'use client';

// Inside "Before you meet": Remember, Ask, Open together, Pray; and afterwards
// the two questions whose answers are next time's Remember and Ask. The same in
// the live app and the sample church.

import { useId, useState, type ReactNode } from 'react';
import { Button } from '@/components/ui';
import { beginDraft, draftKey } from '@/lib/drafts';
import { openTalk } from '@/lib/talk-open';
import { tryTitle, type BeforeYouMeet } from '@/lib/before-you-meet';

function Part({ mark, title, children }: { mark: string; title: string; children: ReactNode }) {
  return (
    <section className="min-w-0 rounded-xl bg-white p-3 ring-1 ring-navy/10 sm:p-4" data-meet-part={title}>
      <h3 className="text-sm font-bold text-navy"><span aria-hidden>{mark}</span> {title}</h3>
      <div className="mt-1 space-y-2 break-words text-base text-gray-700">{children}</div>
    </section>
  );
}

const day = (iso: string) => new Date(iso.length === 10 ? `${iso}T00:00:00` : iso).toLocaleDateString(undefined, { day: 'numeric', month: 'long' });

export function BeforeYouMeetPanel({ name, me, pairingId, about, met, lesson, onLessons, onNote, onTry, onTried, missing = false }: {
  name: string; me: string; pairingId: string;
  about: BeforeYouMeet;
  /** They have just met, so the two questions are open. */
  met: boolean;
  lesson: string | null;
  onLessons: () => void;
  onNote: (body: string) => Promise<void> | void;
  onTry: (title: string, due?: string) => Promise<void> | void;
  /** They tried it: the follow-up is done. */
  onTried: (id: string) => Promise<void> | void;
  /** Something could not be read just now. */
  missing?: boolean;
}) {
  const id = useId();
  const first = name.trim().split(/\s+/)[0] || name;
  const [after, setAfter] = useState(met);
  const [note, setNote] = useState('');
  const [what, setWhat] = useState('');
  const [due, setDue] = useState('');
  const [busy, setBusy] = useState(false);
  const [said, setSaid] = useState<{ words: string; bad?: boolean } | null>(null);

  const keep = async () => {
    setBusy(true); setSaid(null);
    try {
      // Each box empties as its own half is kept, so trying again after a lost
      // signal does not write the first one down twice.
      if (note.trim()) { await onNote(note.trim()); setNote(''); }
      if (what.trim()) { await onTry(tryTitle(what), due || undefined); setWhat(''); setDue(''); }
      setSaid({ words: 'Kept for next time.' });
      setAfter(false);
    } catch { setSaid({ words: 'That could not be kept just now. What is left in the boxes was not kept. Try again.', bad: true }); }
    finally { setBusy(false); }
  };
  const tried = async (which: string) => {
    setBusy(true); setSaid(null);
    try { await onTried(which); } catch { setSaid({ words: 'That could not be kept just now. Try again.', bad: true }); }
    finally { setBusy(false); }
  };

  const box = 'mt-1 w-full min-w-0 rounded-xl bg-white px-4 text-base font-normal text-navy outline-none ring-1 ring-navy/20 focus:ring-2 focus:ring-teal-600';
  const link = 'tap-sm text-left text-sm font-semibold text-navy underline underline-offset-4 disabled:opacity-40';
  const afterwards = after ? (
    <div className="rounded-xl bg-white p-3 ring-1 ring-navy/10 sm:p-4" data-after-you-met>
      <label className="block text-sm font-bold text-navy" htmlFor={`${id}-n`}>What should you remember?</label>
      <textarea id={`${id}-n`} rows={2} maxLength={2000} value={note} onChange={(e) => setNote(e.target.value)} className={`${box} py-2`} />
      <p className="mt-1 text-sm text-gray-600">Leave out anything {first} would not want written down. If somebody is not safe, tell a leader today.</p>
      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-[1fr_12rem]">
        <label className="block min-w-0 text-sm font-bold text-navy">What will {first} try?
          <input maxLength={160} value={what} onChange={(e) => setWhat(e.target.value)} placeholder="In their own words" className={`tap ${box}`} />
        </label>
        <label className="block min-w-0 text-sm font-bold text-navy">When?
          <input type="date" value={due} onChange={(e) => setDue(e.target.value)} className={`tap ${box}`} />
        </label>
      </div>
      <Button className="mt-3" disabled={busy || (!note.trim() && !what.trim())} onClick={() => void keep()}>Keep for next time</Button>
    </div>
  ) : (
    <button type="button" className={link} onClick={() => { setSaid(null); setAfter(true); }} data-meet-after>After you meet: two things to keep</button>
  );

  return (
    <div className="space-y-3">
      {met && afterwards}
      {missing && <p className="text-sm text-gray-600" role="status">Some of this could not be loaded just now.</p>}
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        <Part mark="📓" title="Remember">
          {about.note
            ? <p className="line-clamp-6 whitespace-pre-wrap" data-meet-note>{about.note.body} <span className="text-sm text-gray-600">({day(about.note.at)})</span></p>
            : !missing && <p>Nothing written down yet. After you meet, keep one line here.</p>}
          {about.prayers.map((p, i) => <p key={i} className="line-clamp-3"><span aria-hidden>🙏</span> <span className="sr-only">Asked prayer for: </span>{p}</p>)}
        </Part>
        <Part mark="💬" title="Ask">
          {about.trying && <p className="text-sm text-gray-600">{first} was going to try: <span className="font-semibold text-navy" data-meet-trying>{about.trying.what}</span>{about.trying.due && ` (by ${day(about.trying.due)})`}</p>}
          <p data-meet-ask>{about.ask}</p>
          <div className="flex flex-wrap gap-x-5">
            {/* In the box, never sent: the Guide changes it and presses Send, or says it aloud. */}
            <button type="button" className={link} onClick={() => { const key = draftKey(pairingId, me); if (key) beginDraft(key, about.ask); openTalk(pairingId); }}>Put it in the message box</button>
            {about.trying && <button type="button" disabled={busy} className={link} onClick={() => void tried(about.trying!.id)}>We have talked about it</button>}
          </div>
        </Part>
        <Part mark="📖" title="Open together">
          <p>{lesson ?? 'Whatever they bring. No lesson is waiting.'}</p>
          <button type="button" className={link} onClick={onLessons}>{lesson ? 'Go to the lessons' : 'Choose a lesson'}</button>
        </Part>
        <Part mark="🙏" title="Pray">
          <p>&ldquo;{about.verse.words}&rdquo; <span className="whitespace-nowrap text-sm text-gray-600">{about.verse.where}, KJV</span></p>
          <p>Ask for this in your own words, for {first} and for you.</p>
        </Part>
      </div>
      {!met && afterwards}
      {said && <p role={said.bad ? 'alert' : 'status'} className={`text-sm font-semibold ${said.bad ? 'text-red-700' : 'text-navy'}`}>{said.words}</p>}
    </div>
  );
}
