'use client';

// The Study Room: a room in My Rooms, not a card at the bottom of a tab.
//
// ---------------------------------------------------------------------------
// ASKED FOR, AND GOT WRONG THE FIRST TIME, and then, after it arrived as a card under the Study
// tab: 
//
// In this app a ROOM is a specific thing: an entry in the left rail beside
// Home, My Journey and My Files, with a page of its own. A card inside another
// room's tab is not that, and it also gave a full editor about a third of a
// screen to live in, which is the opposite of what an editor needs.
//
// So: its own route, its own rail entry, and the editor gets the page. It opens
// on arrival rather than behind a button, because walking into the Study Room
// IS asking for it -- the button exists so nobody downloads three megabytes
// while reading something else, and that reason does not apply here.
//
// BOTH HALVES OF THE APP, like every other room. The live one keeps pages in
// the church's own database (and a copy on the device); the walkthrough keeps
// them nowhere and says so.
//
// EVERY ROLE SINCE 20 OCTOBER 2026, no longer a Beta. Each person's room is
// their own.

// ---------------------------------------------------------------------------

import { AppShell } from '@/components/AppShell';
import { LiveAppShell } from '@/components/LiveAppShell';
import { StudyRoom } from '@/components/study/StudyRoom';
import { BeaconSpinner } from '@/components/BeaconLoader';
import { useIsLive } from '@/lib/tutorial';
import { listMyThreads } from '@/lib/live/data';
import { useLiveSession } from '@/lib/live/session';
import { useDemo } from '@/lib/demo/store';

/** Only the two people who have conversations: the same list as the chat bubble. */
const myCompanions = async () => (await listMyThreads()).map((t) => ({ pairingId: t.pairing_id, name: t.other_name }));

function LiveStudyRoom() {
  const { profile } = useLiveSession();
  return (
    <LiveAppShell allow={['ds', 'dm', 'admin', 'executive']}>
      {profile
        ? <StudyRoom me={profile} companions={myCompanions} />
        : <BeaconSpinner inline label="Opening your study room" />}
    </LiveAppShell>
  );
}

function DemoStudyRoom() {
  const { currentUser, db } = useDemo();
  const companions = db.pairings
    .filter((p) => p.status === 'active' && currentUser && (p.ds_id === currentUser.id || p.dm_id === currentUser.id))
    .map((p) => ({ pairingId: p.id, name: db.profiles.find((x) => x.id === (p.ds_id === currentUser?.id ? p.dm_id : p.ds_id))?.full_name ?? 'Unknown' }));
  return (
    <AppShell allow={['ds', 'dm', 'admin', 'executive']}>
      {currentUser
        ? <StudyRoom me={currentUser} companions={async () => companions} demo />
        : <BeaconSpinner inline label="Opening your study room" />}
    </AppShell>
  );
}

export default function StudyRoomPage() {
  if (useIsLive()) return <LiveStudyRoom />;
  return <DemoStudyRoom />;
}
