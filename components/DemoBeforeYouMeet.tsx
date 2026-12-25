'use client';

// "Before you meet", from the sample church's own store.

import { useDemo } from '@/lib/demo/store';
import { BeforeYouMeetPanel } from '@/components/BeforeYouMeetPanel';
import { beforeYouMeet, justMet } from '@/lib/before-you-meet';
import { lessonById, lessonsForStage } from '@/lib/lessons';
import { prayerAuthor, type Pairing } from '@/lib/types';

export function DemoBeforeYouMeet({ pairing, name, onLessons }: { pairing: Pairing; name: string; onLessons: () => void }) {
  const { db, userId, addNote, addFollowUp, toggleFollowUp } = useDemo();
  const me = userId ?? '';
  const now = Date.now();
  const here = <T extends { pairing_id: string }>(rows: T[]) => rows.filter((r) => r.pairing_id === pairing.id);
  const meetings = here(db.meetings).map((m) => ({ startsAt: m.when, status: m.status === 'scheduled' ? 'confirmed' : m.status }));
  const given = here(db.lesson_assignments);
  const lesson = given.map((a) => (a.status === 'completed' ? undefined : lessonById(a.lesson_id))).find(Boolean)
    ?? lessonsForStage(pairing.journey_stage).find((l) => !given.some((a) => a.lesson_id === l.id));
  return (
    <BeforeYouMeetPanel
      name={name} me={me} pairingId={pairing.id} onLessons={onLessons}
      about={beforeYouMeet({
        name, meetings,
        notes: here(db.seeker_notes).filter((n) => n.author_id === me),
        prayers: db.prayer_requests.filter((r) => r.ds_id === pairing.ds_id && prayerAuthor(r) === pairing.ds_id),
        followUps: here(db.follow_ups).filter((f) => f.owner_id === me),
      }, now)}
      met={justMet(meetings, now)}
      lesson={lesson?.title ?? null}
      onNote={(body) => addNote(pairing.id, body)}
      onTry={(title, due) => addFollowUp(pairing.id, title, due)}
      onTried={toggleFollowUp}
    />
  );
}
