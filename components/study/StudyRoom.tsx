'use client';

// The study room, and the gate that keeps it from costing everybody.
//
// ---------------------------------------------------------------------------
// WHAT IT IS: AFFiNE as a room of its own, like the library page, with the
// whole editor under the Hope Beacon brand.
//
// FOR EVERYBODY SINCE 20 OCTOBER 2026, no longer a Beta. A Guide preparing a study, a Director's notes
// on a sermon: the room is each person's own, whoever they are. What it holds
// is still theirs alone (study_docs and study_blobs are owner-only); a Guide
// sees only that their Explorer has been working, never what they wrote
// (study_room_pulse).
//
// THE ONE RULE OF THIS FILE. The editor is the heaviest thing in the app --
// around 800 kB gzipped against roughly 540 kB for everything else put
// together. It is loaded here with next/dynamic and ssr:false, which is what
// puts it in its own chunk and keeps it out of the shared bundle. A plain
// import instead of this one would put it on the sign-in screen.
//
// THERE IS NO LONGER A BUTTON, and that is the point rather than a loosening.
// The room has a route of its own and nothing else renders it, so walking into
// /study IS the asking -- and tests/the-study-room-is-paid-for-on-arrival.mjs
// holds that: one importer, arriving dynamically, rendered from one route.
// ---------------------------------------------------------------------------

import { useMemo } from 'react';
import { useRouter } from 'next/navigation';
import dynamic from 'next/dynamic';

import { STUDY_ROOM, SupabaseDocSource } from '@/lib/study/doc-source';
import { SupabaseBlobSource } from '@/lib/study/blob-source';
import { LocalBlobSource, LocalDocSource, canKeepOnThisDevice } from '@/lib/study/local-source';
import { forgetOtherPeoplesRooms } from '@/lib/study/local-names';
import { MemoryDocSource } from '@/lib/study/memory-source';
import { db } from '@/lib/live/data';
import { BeaconSpinner } from '@/components/BeaconLoader';
import type { Companion } from '@/lib/one-thing';
import type { Profile, Role } from '@/lib/types';
import type { StudySources } from '@/components/study/StudyRoomEditor';

const StudyRoomEditor = dynamic(
  () => import('@/components/study/StudyRoomEditor').then((m) => m.StudyRoomEditor),
  {
    ssr: false,
    // FULL SCREEN WHILE IT ARRIVES, because the room it is loading is full
    // screen. A spinner in a card, replaced a second later by something that
    // covers the window, is two different screens in a row for no reason.
    loading: () => (
      <div className="fixed inset-0 z-50 grid place-items-center bg-[#f6f4f0]">
        <BeaconSpinner inline label="Opening your study room" />
      </div>
    ),
  },
);

/** Out of the room: back to each person's own home in the app. */
const HOME: Record<Role, string> = { ds: '/ds', dm: '/dm', admin: '/admin', executive: '/admin' };

export function StudyRoom({ me, companions, demo = false }: {
  /** The people this reader already has a conversation with. */
  companions: () => Promise<Companion[]>;
  me: Profile;
  demo?: boolean;
}) {
  const router = useRouter();

  // A FACTORY, AND STABLE. Stable because a new function each render remounts
  // the editor and throws away whatever somebody was typing. A factory because
  // the live sources need a database client and asking for one during render
  // throws when the app is not connected -- which does not show an error, it
  // shows an empty room.
  //
  // THIS DEVICE FIRST, THE CHURCH'S DATABASE BEHIND IT (lib/study/local-source.ts).
  // A browser that will not keep a copy (some private windows) gets the room
  // straight from the database, as before. The walkthrough keeps nothing
  // anywhere, and says so.
  const makeSources = useMemo(() => async (): Promise<StudySources> => {
    if (demo) {
      return { docs: new MemoryDocSource(), shadows: [], shadowBlobs: [], remote: null, onDevice: false };
    }
    const remote = new SupabaseDocSource(db(), me.id, STUDY_ROOM);
    const remoteBlobs = new SupabaseBlobSource(db(), me.id, STUDY_ROOM);
    if (await canKeepOnThisDevice()) {
      // Whoever used this device before keeps nothing here.
      await forgetOtherPeoplesRooms(me.id).catch(() => undefined);
      return {
        docs: new LocalDocSource(me.id, STUDY_ROOM),
        shadows: [remote],
        blobs: new LocalBlobSource(me.id, STUDY_ROOM),
        shadowBlobs: [remoteBlobs],
        remote,
        onDevice: true,
      };
    }
    return { docs: remote, shadows: [], blobs: remoteBlobs, shadowBlobs: [], remote, onDevice: false };
  }, [demo, me.id]);

  return (
    <StudyRoomEditor
      makeSources={makeSources}
      companions={companions}
      ownerId={me.id}
      role={me.role}
      demo={demo}
      // Whoever may write lessons. The sample church has no lesson form to take it to.
      onMakeLesson={!demo && me.role !== 'ds' ? () => router.push('/office?room=studies') : undefined}
      onExit={() => router.push(HOME[me.role] ?? '/church')}
    />
  );
}

export default StudyRoom;
