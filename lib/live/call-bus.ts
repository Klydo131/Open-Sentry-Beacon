'use client';

// "Call this person", from any screen, to the one place that runs calls.
//
// components/live/CallHost.tsx is drawn once, in the signed-in shell, and owns
// the camera, the connection and the call screen. A button anywhere -- the
// conversation's header, a leader's list of Guides -- asks it through this,
// so there is never a second call screen and never a second camera open.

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
