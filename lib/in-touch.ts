// "Already in touch": a Guide's own word that they phoned, or met after
// church, so the app stops saying it has been quiet (lib/turn-first.ts).
//
// Only a time, on this device, under the Guide's own account. It says nothing
// about what was talked of, nobody else can see it, and signing out removes it
// (lib/reading-place.ts, forgetEveryPlace).

const keyOf = (me: string, pairingId: string) => `hb-touch:${me}:${pairingId}`;

export function readTouch(me: string, pairingId: string): string | null {
  try {
    const at = localStorage.getItem(keyOf(me, pairingId));
    return at && !Number.isNaN(Date.parse(at)) ? at : null;
  } catch { return null; }
}

export function keepTouch(me: string, pairingId: string): void {
  try { localStorage.setItem(keyOf(me, pairingId), new Date().toISOString()); } catch { /* this visit only */ }
}
