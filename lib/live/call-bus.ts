'use client';

// "Call this person", from any screen, to the one host that runs calls
// (components/live/CallHost.tsx), and whether calls are on at all. The root
// layout reads this file, so it imports nothing beyond React: every page
// loads what the layout loads.

import { useEffect, useState } from 'react';

export interface CallAsk {
  otherId: string;
  otherName: string;
  video: boolean;
  /** The pairing, when it is a Guide and their Explorer: a report from the call carries it. */
  pairingId?: string;
}

const EVENT = 'beacon:start-call';

export function askToCall(ask: CallAsk): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent<CallAsk>(EVENT, { detail: ask }));
}

export function onAskToCall(run: (ask: CallAsk) => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const listener = (event: Event) => run((event as CustomEvent<CallAsk>).detail);
  window.addEventListener(EVENT, listener);
  return () => window.removeEventListener(EVENT, listener);
}

/** Fired after a leader changes the church's setting, so this device picks it up at once. */
export const CALLS_SETTING_CHANGED = 'beacon:calls-setting';

/**
 * Whether the signed-in person's church has calls on. The one place every
 * screen asks, so all of them change together when a leader flips the switch.
 * The data layer is fetched on first use, never with the page.
 */
export function useCallsOn(enabled = true): boolean {
  const [on, setOn] = useState(false);
  useEffect(() => {
    if (!enabled) return;
    let alive = true;
    const check = async () => {
      const { myCallSettings } = await import('@/lib/live/calls');
      const settings = await myCallSettings();
      if (alive) setOn(settings.available && settings.on);
    };
    const onVisible = () => { if (document.visibilityState === 'visible') void check(); };
    void check();
    window.addEventListener(CALLS_SETTING_CHANGED, check);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      alive = false;
      window.removeEventListener(CALLS_SETTING_CHANGED, check);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [enabled]);
  return enabled && on;
}
