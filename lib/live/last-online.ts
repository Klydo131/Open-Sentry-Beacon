'use client';

// "typing", "Online" and "Last online", in a conversation.
//
// The database decides who may know (20261224120000_online_is_between_two_people):
// the other person in an active conversation, when both show theirs. One call
// says "I am here" and asks about them, so there is no second door to guard. It
// is asked for, not broadcast: a hidden or paused conversation goes quiet at the
// next question, and only the screen being looked at asks.
//
// A database without the update answers nothing, and nothing is shown.

import { useEffect, useRef, useState } from 'react';
import { db } from '@/lib/live/data';
import { isMissingFromDatabase } from '@/lib/live/not-yet';
import type { Whereabouts } from '@/lib/talk/whereabouts';

const HERE_MS = 60_000;
const QUIET_MS = 15_000;
const CLOSE_MS = 4_000;

const CHANGED = 'beacon:last-online';

let missing = false;

async function pulse(pairingId: string | null, typing: boolean): Promise<Whereabouts | null> {
  if (missing) return null;
  const { data, error } = await db().rpc('talk_pulse', { p_pairing: pairingId, p_typing: typing });
  if (error) { missing = isMissingFromDatabase(error); return null; }
  return data as Whereabouts;
}

/** Say "I am here" once a minute while this tab is the one being looked at. */
export function useHere(enabled: boolean): void {
  useEffect(() => {
    if (!enabled) return undefined;
    const say = () => { if (!document.hidden) void pulse(null, false).catch(() => {}); };
    say();
    const every = window.setInterval(say, HERE_MS);
    document.addEventListener('visibilitychange', say);
    return () => { window.clearInterval(every); document.removeEventListener('visibilitychange', say); };
  }, [enabled]);
}

/**
 * The person across from me, while their conversation is open. `words` is what is
 * in the message box: it is never sent, only the fact that it just changed.
 */
export function useWhereabouts(pairingId: string, words: string): readonly [Whereabouts | null, () => void] {
  const [them, setThem] = useState<Whereabouts | null>(null);
  const typedAt = useRef(0);
  const before = useRef({ pairingId, words });
  const ask = useRef<() => void>(() => {});

  useEffect(() => {
    setThem(null);
    if (!pairingId) return undefined;
    let alive = true;
    let timer = 0;
    let asked = 0;
    const go = async () => {
      window.clearTimeout(timer);
      if (!alive) return;
      if (document.hidden) { setThem(null); return; }
      const mine = ++asked;
      const typing = Date.now() - typedAt.current < CLOSE_MS;
      const answer = await pulse(pairingId, typing).catch(() => null);
      if (!alive || mine !== asked) return;
      setThem((was) => (JSON.stringify(was) === JSON.stringify(answer) ? was : answer));
      if (missing) return;
      timer = window.setTimeout(() => void go(), typing || answer?.online ? CLOSE_MS : QUIET_MS);
    };
    ask.current = () => void go();
    void go();
    const seen = () => void go();
    document.addEventListener('visibilitychange', seen);
    window.addEventListener(CHANGED, seen);
    return () => {
      alive = false;
      ask.current = () => {};
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', seen);
      window.removeEventListener(CHANGED, seen);
    };
  }, [pairingId]);

  // The first letter is said at once; after that the clock above keeps it going.
  // Sending empties the box, and that is said at once too.
  useEffect(() => {
    const was = before.current;
    before.current = { pairingId, words };
    // Another conversation, or its unsent words coming back, is not typing.
    if (was.pairingId !== pairingId || was.words === words || !document.activeElement?.closest('[data-chat-composer]')) return;
    const already = Date.now() - typedAt.current < CLOSE_MS;
    typedAt.current = words.trim() ? Date.now() : 0;
    if (already !== !!words.trim()) ask.current();
  }, [pairingId, words]);

  return [them, () => ask.current()] as const;
}

/** Whether I show mine, and the time that is kept. Null where the database cannot say. */
export async function myLastOnline(): Promise<{ shown: boolean; seen_at: string | null } | null> {
  const { data, error } = await db().rpc('my_last_online');
  if (error) {
    if (isMissingFromDatabase(error)) return null;
    throw new Error(error.message);
  }
  return data as { shown: boolean; seen_at: string | null } | null;
}

export async function showWhenOnline(on: boolean): Promise<void> {
  const { error } = await db().rpc('show_when_online', { p_on: on });
  if (error) throw new Error(error.message);
  // A conversation open beside the switch asks again now, not in a few seconds.
  window.dispatchEvent(new Event(CHANGED));
}
