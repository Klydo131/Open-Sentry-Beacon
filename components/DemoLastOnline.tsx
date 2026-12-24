'use client';

// "Typing" and "Last online" in the tutorial: sample answers about sample
// people, and the same switch. Nothing is asked of anybody and nothing is sent.

import { useEffect, useState } from 'react';
import { LastOnlineCard } from '@/components/LastOnline';
import { useDemo } from '@/lib/demo/store';
import type { Whereabouts } from '@/lib/talk/whereabouts';

const KEY = 'beacon-demo-last-online';
const CHANGED = 'beacon:demo-last-online';
const read = () => { try { return localStorage.getItem(KEY) !== 'off'; } catch { return true; } };

export function DemoLastOnline() {
  const [shown, setShown] = useState(true);
  useEffect(() => setShown(read()), []);
  return (
    <LastOnlineCard
      shown={shown}
      onChange={(on) => {
        setShown(on);
        try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch { /* Kept for this visit only. */ }
        window.dispatchEvent(new Event(CHANGED));
      }}
    />
  );
}

/** The first conversation is with somebody who is here; the others were here yesterday. */
export function useSampleWhereabouts(pairingId: string): Whereabouts | null {
  const { db } = useDemo();
  const [them, setThem] = useState<Whereabouts | null>(null);
  // On a wide screen the conversation can be open beside the switch.
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    const look = () => setHidden(!read());
    look();
    window.addEventListener(CHANGED, look);
    return () => window.removeEventListener(CHANGED, look);
  }, []);
  const here = !!pairingId && db.pairings.find((p) => p.status === 'active')?.id === pairingId;
  useEffect(() => {
    if (!pairingId || hidden) { setThem(null); return undefined; }
    if (!here) {
      const at = new Date();
      at.setDate(at.getDate() - 1);
      at.setHours(19, 30, 0, 0);
      setThem({ shown: true, seen: at.toISOString() });
      return undefined;
    }
    setThem({ shown: true, online: true, typing: true });
    const timer = window.setTimeout(() => setThem({ shown: true, online: true }), 4000);
    return () => window.clearTimeout(timer);
  }, [pairingId, here, hidden]);
  return them;
}
