'use client';

// The screen stays lit while somebody is using it without touching it: a hymn
// on a music stand, or a phone in the middle of a table.

import { useEffect } from 'react';

type Lock = { release: () => Promise<void> };

export function useAwake(on: boolean) {
  useEffect(() => {
    if (!on) return undefined;
    const nav = navigator as Navigator & { wakeLock?: { request: (kind: 'screen') => Promise<Lock> } };
    let lock: Lock | null = null;
    let gone = false;
    // A browser lets go of it whenever the app is put away, so it is asked for again.
    const ask = () => {
      if (document.hidden) return;
      nav.wakeLock?.request('screen')
        .then((l) => { if (gone) void l.release().catch(() => {}); else lock = l; })
        .catch(() => { /* not offered here */ });
    };
    ask();
    document.addEventListener('visibilitychange', ask);
    return () => { gone = true; document.removeEventListener('visibilitychange', ask); void lock?.release().catch(() => {}); };
  }, [on]);
}
