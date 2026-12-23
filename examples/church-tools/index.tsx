'use client';

// An example of a church's own tool. Copy this folder's index.tsx to
// `church-tools/index.tsx` in YOUR OWN copy, and change it
// (docs/CHURCH-TOOLS.md). It sends what is typed to the church's own server and
// shows the answer as plain writing, never as a web page.

import { useState } from 'react';
import type { ChurchTool, ChurchToolProps } from '@/lib/church-tools/contract';

function Panel({ ask }: ChurchToolProps) {
  const [words, setWords] = useState('');
  const [answer, setAnswer] = useState('');
  const [why, setWhy] = useState('');
  const [busy, setBusy] = useState(false);
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true); setWhy(''); setAnswer('');
        try { setAnswer(await ask(words)); } catch (cause) { setWhy(cause instanceof Error ? cause.message : 'Try again.'); }
        setBusy(false);
      }}
    >
      <label className="block font-semibold text-navy" htmlFor="own-tool">What would you like help with?</label>
      <textarea id="own-tool" rows={4} maxLength={8000} value={words} onChange={(e) => setWords(e.target.value)}
        className="mt-2 w-full rounded-xl border border-gray-300 bg-white p-3 text-navy" />
      <button type="submit" disabled={busy || !words.trim()} className="tap mt-3 rounded-full bg-navy px-6 font-semibold text-white disabled:opacity-50">
        {busy ? 'Asking…' : 'Ask'}
      </button>
      {why && <p role="alert" className="mt-3 text-navy">{why}</p>}
      {answer && <p className="mt-4 whitespace-pre-wrap text-navy" data-own-answer>{answer}</p>}
    </form>
  );
}

const tools: ChurchTool[] = [
  {
    id: 'example',
    label: 'Example',
    about: 'Sends what you write to your church’s server and shows what it answers.',
    notice: 'Do not write anybody’s name or anything told to you in confidence. Your church’s server reads what you send.',
    for: ['dm', 'admin', 'executive'],
    Panel,
  },
];
export default tools;
