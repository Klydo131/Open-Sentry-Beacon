'use client';

// "Before you meet", from the live database. Everything here is something this
// Guide may already read; nothing is asked for that another screen of theirs
// does not ask for.

import { useCallback, useEffect, useState } from 'react';
import * as live from '@/lib/live/data';
import { BeforeYouMeetPanel } from '@/components/BeforeYouMeetPanel';
import { beforeYouMeet, justMet, nextLesson } from '@/lib/before-you-meet';
import { useKeepUp, KEEP_UP_FOLLOW_UPS } from '@/lib/live/keep-up';

type Read = { about: ReturnType<typeof beforeYouMeet>; met: boolean; lesson: string | null; missing: boolean };

/** The next lesson in the order the Lessons tab shows them. */
async function lessonFor(explorer: string): Promise<string | null> {
  const [series, index, read] = await Promise.all([live.listLessonSeries(), live.listLessonIndex(), live.listReadsFor(explorer)]);
  const inOrder = series.flatMap((s) => index.filter((l) => l.series_id === s.id));
  return nextLesson(inOrder, new Set(read))?.title ?? null;
}

export function LiveBeforeYouMeet({ me, pairingId, explorerId, name, onLessons }: {
  me: string; pairingId: string; explorerId: string; name: string; onLessons: () => void;
}) {
  const [read, setRead] = useState<Read | null>(null);
  const load = useCallback(async () => {
    let missing = false;
    const or = <T,>(ask: Promise<T>, none: T) => ask.catch(() => { missing = true; return none; });
    const [notes, prayers, followUps, times, lesson] = await Promise.all([
      or(live.listNotes(pairingId), []), or(live.listPrayerRequests(), []), or(live.listFollowUps(), []),
      or(live.listRosterMeetings(), []), or(lessonFor(explorerId), null),
    ]);
    const now = Date.now();
    const meetings = times.filter((m) => m.pairing_id === pairingId).map((m) => ({ startsAt: m.starts_at, status: m.status }));
    setRead({
      about: beforeYouMeet({
        name, notes, meetings,
        prayers: prayers.filter((r) => r.ds_id === explorerId && live.isExplorersOwn(r)),
        followUps: followUps.filter((f) => f.pairing_id === pairingId && f.owner_id === me),
      }, now),
      met: justMet(meetings, now), lesson, missing,
    });
  }, [me, pairingId, explorerId, name]);
  useEffect(() => { void load(); }, [load]);
  useKeepUp(KEEP_UP_FOLLOW_UPS, load);

  if (!read) return <p role="status" className="text-sm text-gray-600">Loading…</p>;
  const then = (doing: Promise<void>) => doing.then(load);
  return (
    <BeforeYouMeetPanel
      name={name} me={me} pairingId={pairingId} onLessons={onLessons} {...read}
      onNote={(body) => then(live.addNote(pairingId, body))}
      onTry={(title, due) => then(live.addFollowUp(pairingId, title, due))}
      onTried={(id) => then(live.toggleFollowUp(id, true))}
    />
  );
}
