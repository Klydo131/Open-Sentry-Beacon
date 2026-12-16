'use client';

// Where calls live: above the routes, beside the music player, so a call
// survives moving between pages. The host is fetched only for a signed-in
// member whose church has calls on; nobody else downloads it or opens a
// realtime channel for it. Once loaded it stays for the session, so a call is
// never cut off by a settings check; switching calls off stops new ones at the
// database at once.

import { useEffect, useState, type ComponentType } from 'react';
import { useLiveSession } from '@/lib/live/session';
import { useTutorialMode } from '@/lib/tutorial';
import { useCallsOn } from '@/lib/live/call-bus';

export function LiveCalls() {
  const { profile } = useLiveSession();
  const { tutorial } = useTutorialMode();
  const signedIn = !tutorial && Boolean(profile);
  const on = useCallsOn(signedIn);
  const [Host, setHost] = useState<ComponentType | null>(null);

  useEffect(() => {
    if (!on || Host) return;
    let alive = true;
    void import('@/components/live/CallHost').then((m) => { if (alive) setHost(() => m.CallHost); });
    return () => { alive = false; };
  }, [on, Host]);

  return signedIn && Host ? <Host /> : null;
}
