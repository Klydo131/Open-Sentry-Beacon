'use client';

// A question to be asked again later: written on a page (StudyInsertBar.tsx,
// More) or in Review itself.

import { useEffect, useId, useRef, useState } from 'react';

import { BACK_MAX, FRONT_MAX } from '@/lib/study/review';

export function StudyAsk({ question = '', answer = '', saveLabel = 'Ask me later', onSave, onCancel }: {
  question?: string;
  answer?: string;
  saveLabel?: string;
  onSave: (question: string, answer: string) => void;
  onCancel: () => void;
}) {
  const [q, setQ] = useState(question);
  const [a, setA] = useState(answer);
  const first = useRef<HTMLTextAreaElement>(null);
  const id = useId();
  useEffect(() => { first.current?.focus(); }, []);
  const ready = Boolean(q.trim() && a.trim());
  return (
    <form
      className="sr-ask"
      data-study-ask
      onSubmit={(e) => { e.preventDefault(); if (ready) onSave(q, a); }}
      onKeyDown={(e) => { if (e.key === 'Escape') { e.stopPropagation(); onCancel(); } }}
    >
      <label className="sr-filing-label" htmlFor={`${id}q`}>Question</label>
      <textarea ref={first} id={`${id}q`} rows={2} maxLength={FRONT_MAX} value={q} onChange={(e) => setQ(e.target.value)} placeholder="What do I want to remember? One thing is best." className="sr-ask-box" />
      <label className="sr-filing-label mt-3" htmlFor={`${id}a`}>Answer</label>
      <textarea id={`${id}a`} rows={2} maxLength={BACK_MAX} value={a} onChange={(e) => setA(e.target.value)} placeholder="In your own words" className="sr-ask-box" />
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="submit" disabled={!ready} className="sr-bible-button sr-bible-button--main tap-sm">{saveLabel}</button>
        <button type="button" onClick={onCancel} className="sr-bible-button tap-sm">Cancel</button>
      </div>
    </form>
  );
}
