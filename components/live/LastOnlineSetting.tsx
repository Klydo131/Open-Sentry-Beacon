'use client';

// The switch for "typing" and "Last online" in a live church's Settings.

import { useEffect, useState } from 'react';
import { LastOnlineCard } from '@/components/LastOnline';
import { Notice, errorText } from '@/components/live/shared';
import { useLiveSession } from '@/lib/live/session';
import { myLastOnline, showWhenOnline } from '@/lib/live/last-online';

export function LiveLastOnline() {
  const { profile } = useLiveSession();
  const [shown, setShown] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const talks = profile?.role === 'dm' || profile?.role === 'ds';

  useEffect(() => {
    if (!talks) return;
    void myLastOnline().then((mine) => setShown(mine ? mine.shown : null)).catch(() => {});
  }, [talks]);

  // Nothing to switch: no conversations, or a database without the update.
  if (!talks || shown === null) return null;

  const change = async (on: boolean) => {
    setBusy(true);
    setError('');
    try {
      await showWhenOnline(on);
      setShown(on);
    } catch (cause) {
      setError(errorText(cause));
    } finally {
      setBusy(false);
    }
  };

  return (
    <LastOnlineCard shown={shown} busy={busy} onChange={(on) => void change(on)}>
      {error && <div className="mt-3"><Notice tone="error">{error}</Notice></div>}
    </LastOnlineCard>
  );
}
