'use client';

// The church's switch for calls, and the Guide's way to ask for one
// (docs/VIDEO-CALLS.md).
//
// OFF AS THE APP COMES. A leader switches calls on here; separately, and only
// after that, on for members under eighteen whose guardian consent has been
// recorded. The database refuses every call the switch does not allow, so this
// card is the way to say yes, never the thing that keeps anybody out.

import { useEffect, useState } from 'react';
import { Card } from '@/components/ui';
import { Notice, errorText } from '@/components/live/shared';
import * as calls from '@/lib/live/calls';

export function LiveCallSettings() {
  const [state, setState] = useState<(calls.CallSettings & { churchId: string | null }) | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => { void calls.myCallSettings().then(setState); }, []);

  // A database without calls yet: nothing to switch, and nothing said.
  if (!state || !state.available || !state.churchId) return null;

  const change = async (on: boolean, minors: boolean) => {
    if (!state.churchId) return;
    if (minors && !state.minors && !confirm(
      'Switch calls on for members under 18?\n\n'
      + 'Only those whose guardian consent you have recorded can be called, and only by their own Guide. '
      + 'Every call is logged, and they are told so on the call screen. Check this matches your church\'s '
      + 'safeguarding policy and the consent forms you hold.',
    )) return;
    setBusy(true);
    setError('');
    try {
      await calls.setChurchCalls(state.churchId, on, on && minors);
      setState({ ...state, on, minors: on && minors });
    } catch (cause) {
      setError(errorText(cause));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div data-call-settings>
    <Card className="p-5">
      <h2 className="text-xl font-bold text-navy">Calls</h2>
      <p className="mt-1 text-sm text-gray-600">
        Video and voice calls inside the app. A Guide and their own Explorer can call each other, and you can
        call a Guide. Guides cannot call you; they can ask you to call them. Nobody calls an Explorer except
        their own Guide. Calls are never recorded; the time and length of each are kept.
      </p>
      {error && <div className="mt-3"><Notice tone="error">{error}</Notice></div>}
      <label className="mt-4 flex items-start gap-3 text-sm">
        <input
          type="checkbox"
          className="mt-1 h-5 w-5"
          checked={state.on}
          disabled={busy}
          onChange={(e) => void change(e.target.checked, e.target.checked && state.minors)}
        />
        <span><span className="font-semibold text-navy">Calls are on for this church</span><br />
          <span className="text-gray-600">Off until you switch them on.</span></span>
      </label>
      <label className={`mt-3 flex items-start gap-3 text-sm ${state.on ? '' : 'opacity-50'}`}>
        <input
          type="checkbox"
          className="mt-1 h-5 w-5"
          checked={state.minors}
          disabled={busy || !state.on}
          onChange={(e) => void change(true, e.target.checked)}
        />
        <span><span className="font-semibold text-navy">Also for members under 18</span><br />
          <span className="text-gray-600">Only those whose guardian consent you have recorded.</span></span>
      </label>
    </Card>
    </div>
  );
}

/** A Guide asks the church's leaders to call them. Drawn only where calls are on. */
export function AskForACall() {
  const [on, setOn] = useState(false);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState('');
  const [error, setError] = useState('');

  useEffect(() => { void calls.myCallSettings().then((s) => setOn(s.available && s.on)); }, []);
  if (!on) return null;

  const send = async () => {
    setBusy(true);
    setError('');
    try {
      await calls.requestCall(note);
      setSent('Sent. Your church\'s leaders have been told, and one of them will call you.');
      setNote('');
    } catch (cause) {
      setError(errorText(cause));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div data-ask-for-call className="mt-4">
    <Card className="p-5">
      <h2 className="text-lg font-bold text-navy">Talk to a leader</h2>
      <p className="mt-1 text-sm text-gray-600">Ask your church&apos;s leaders to call you. They are told straight away.</p>
      {sent && <div className="mt-3"><Notice tone="success">{sent}</Notice></div>}
      {error && <div className="mt-3"><Notice tone="error">{error}</Notice></div>}
      <input
        type="text"
        value={note}
        maxLength={200}
        onChange={(e) => setNote(e.target.value)}
        placeholder="What it is about (optional)"
        className="mt-3 w-full rounded-xl border border-black/10 px-3 py-2 text-base"
        aria-label="What the call is about"
      />
      <button
        type="button"
        disabled={busy}
        onClick={() => void send()}
        className="tap mt-3 rounded-full bg-navy px-5 font-semibold text-white disabled:opacity-60"
      >
        Ask for a call
      </button>
    </Card>
    </div>
  );
}
