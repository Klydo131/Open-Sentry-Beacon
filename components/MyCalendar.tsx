'use client';

// Whose appointments the side panel's calendar draws: the signed-in person's
// from their church, or the sample person's.

import { useCallback, useEffect, useMemo, useState } from 'react';
import { CalendarCard, MONTHS_BACK, type CalendarRow } from '@/components/CalendarCard';
import { useDemo } from '@/lib/demo/store';
import { clearedMeetings } from '@/lib/live/cleared-meetings';
import * as live from '@/lib/live/data';
import { humanError } from '@/lib/live/errors';
import { KEEP_UP_MEETINGS, useKeepUp } from '@/lib/live/keep-up';
import { useLiveSession } from '@/lib/live/session';
import type { RoomTheme } from '@/lib/room-theme';

interface Look { theme: RoomTheme; inkOn: (colour: string) => string }

const planFor = (role?: string) => (role === 'dm' ? '/dm' : role === 'ds' ? '/ds' : undefined);

export function LiveCalendar(look: Look) {
  const { profile, session } = useLiveSession();
  const [rows, setRows] = useState<CalendarRow[] | null>(null);
  const [error, setError] = useState('');
  const role = profile?.role;

  const load = useCallback(async () => {
    if (!role) return;
    try {
      const now = new Date();
      const meetings = await live.listMyMeetings(new Date(now.getFullYear(), now.getMonth() - MONTHS_BACK, 1));
      // Cleared from their own list (lib/live/cleared-meetings.ts), or over and off.
      const cleared = clearedMeetings();
      const kept = meetings.filter((m) => live.isStillOn(m) || m.status === 'done' || m.status === 'missed'
        || (!cleared.has(m.id) && new Date(m.starts_at).getTime() > now.getTime()));
      // A name that cannot be read is left out; the appointments still show.
      const mine = role === 'ds' && kept.length ? await live.getMyPairing().catch(() => null) : null;
      const theirs = role !== 'ds' && kept.length ? await live.listPairings().catch(() => []) : [];
      setRows(kept.map((m) => ({
        id: m.id, title: m.title, startsAt: m.starts_at, mode: m.mode, location: m.location, status: m.status,
        withName: (role === 'ds' ? (mine?.id === m.pairing_id ? mine.dm_name : '') : theirs.find((p) => p.id === m.pairing_id)?.ds_name) ?? '',
        href: role === 'dm' ? `/dm/${m.pairing_id}` : '/ds',
      })));
      setError('');
    } catch (cause) {
      setError(humanError(cause, 'Could not load your calendar.'));
    }
  }, [role]);
  useEffect(() => { void load(); }, [load]);
  useKeepUp(KEEP_UP_MEETINGS, load);

  return <CalendarCard {...look} rows={rows} email={session?.user?.email} error={error} plan={planFor(role)} />;
}

export function SampleCalendar(look: Look) {
  const { db, currentUser } = useDemo();
  const rows = useMemo<CalendarRow[]>(() => db.meetings.flatMap((m) => {
    const pair = db.pairings.find((p) => p.id === m.pairing_id && (p.dm_id === currentUser?.id || p.ds_id === currentUser?.id));
    if (!pair || (m.status !== 'scheduled' && m.status !== 'done')) return [];
    const guide = pair.dm_id === currentUser?.id;
    return [{
      id: m.id, title: m.title, startsAt: m.when, mode: m.mode, location: m.location,
      status: m.status === 'done' ? 'done' as const : 'confirmed' as const,
      withName: db.profiles.find((x) => x.id === (guide ? pair.ds_id : pair.dm_id))?.full_name ?? '',
      href: guide ? `/dm/${pair.id}` : '/ds',
    }];
  }), [db.meetings, db.pairings, db.profiles, currentUser?.id]);
  return <CalendarCard {...look} rows={rows} plan={planFor(currentUser?.role)} />;
}
