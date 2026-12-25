'use client';

// "Call instead?": beside an appointment whose time has come, and after a
// silence. Voice, because it asks less of somebody than their face does; the
// chat's own menu still offers video.
//
// IT IS DRAWN ONLY WHERE A CALL COULD GO THROUGH: calls on for the church, and
// for an Explorer who is under 18 (or has given no birthday, which counts the
// same) the second switch and a recorded guardian's consent. The database
// decides again when it is pressed (docs/VIDEO-CALLS.md).

import { useEffect, useState } from 'react';
import { askToCall, CALLS_SETTING_CHANGED } from '@/lib/live/call-bus';
import { isMinor } from '@/lib/minor';

/** The Explorer of the two, whichever of them is looking. `sample`: the sample church, where nothing rings. */
export type CallExplorer = { birthday?: string | null; guardian_consent_at?: string | null } | 'sample';

/** An hour either side of an agreed time. */
export const callTime = (startsAt: string, now = Date.now()) => Math.abs(new Date(startsAt).getTime() - now) <= 3_600_000;

export function CallInstead({ otherId, name, pairingId, explorer, label = 'Call instead?', className }: {
  otherId: string; name: string; pairingId: string; explorer: CallExplorer; label?: string; className: string;
}) {
  const sample = explorer === 'sample';
  const child = !sample && (!explorer.birthday || isMinor(explorer.birthday));
  const consent = !sample && !!explorer.guardian_consent_at;
  const [may, setMay] = useState(sample);
  useEffect(() => {
    if (sample) return;
    let alive = true;
    const check = async () => {
      const { myCallSettings } = await import('@/lib/live/calls');
      const s = await myCallSettings();
      if (alive) setMay(s.available && s.on && (!child || (s.minors && consent)));
    };
    void check();
    window.addEventListener(CALLS_SETTING_CHANGED, check);
    return () => { alive = false; window.removeEventListener(CALLS_SETTING_CHANGED, check); };
  }, [sample, child, consent]);
  if (!may) return null;
  return (
    <button type="button" data-call-instead className={className} aria-label={`Voice call with ${name}`}
      onClick={() => askToCall({ otherId, otherName: name, video: false, pairingId })}>
      <span aria-hidden>📞</span> {label}
    </button>
  );
}
