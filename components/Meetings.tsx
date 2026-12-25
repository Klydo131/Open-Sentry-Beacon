'use client';

import { scrollMotion } from '@/lib/motion';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useDemo } from '@/lib/demo/store';
import { Card, Button } from '@/components/ui';
import type { Meeting } from '@/lib/types';
import dynamic from 'next/dynamic';
import { CallInstead, callTime } from '@/components/CallInstead';
import { AfterMeeting } from '@/components/AfterMeeting';
import { AddToCalendar } from '@/components/AddToCalendar';
import { PlanTime } from '@/components/PlanTime';
import { dayWords, weekOn } from '@/lib/meeting-day';
import { UsedBefore, useUsedBefore } from '@/components/UsedBefore';
import { MeetingRecord } from '@/components/MeetingRecord';
import { searchSamplePlaces } from '@/lib/demo/sample-places';
import { hasLink, joinLabel, joinUrl, placeLabel, placeUrl, wordsBesideLink } from '@/lib/live/meeting-link';

// Wanted once the form is open, so it is not part of what every page loads first.
const PlaceSearch = dynamic(() => import('@/components/PlaceSearch').then((m) => m.PlaceSearch), { ssr: false, loading: () => <div aria-hidden className="min-h-[5.5rem]" /> });

// Shared scheduling card for a pairing — used by both the missionary and the
// seeker. Schedule a call or an in-person study time, see what's coming up
// (with a "Soon" flag for the next 24h), and cancel. Both sides are notified.
// Where an in-person meeting is, as one button.
//
// Deliberately a link, not an embedded map. An embed needs a Google Maps API
// key, which means a billing account, a key in the hosting environment and a
// key that leaks the moment it reaches the browser -- a lot of moving parts for
// a church, to show a picture of a place they already know. A link opens the
// map app the person already has, with their own saved places and directions.
//
// The SAME rule as the live app (lib/live/meeting-link.ts): a pinned place, or
// a pasted map link, opens that exact spot; anything else becomes a map search
// for the words. It used to be a search for the whole field, which turned a
// pinned place's link into a search for the link itself.
function mapsUrl(place: string | undefined): string | null {
  return placeUrl('in_person', place);
}

export function Meetings({ pairingId }: { pairingId: string }) {
  const { db, userId, scheduleMeeting, cancelMeeting, markMeeting } = useDemo();
  const pair = db.pairings.find((p) => p.id === pairingId);
  const other = db.profiles.find((p) => p.id === (pair?.dm_id === userId ? pair?.ds_id : pair?.dm_id));
  const [title, setTitle] = useState('');
  const [when, setWhen] = useState('');
  const [mode, setMode] = useState<Meeting['mode']>('online');
  const [location, setLocation] = useState('');
  // Change an appointment: the form fills with it, and sending books the new
  // time and calls the old one off, as the live app does (LiveMeetings.tsx).
  const [changing, setChanging] = useState<Meeting | null>(null);
  const form = useRef<HTMLDivElement>(null);
  const [planning, setPlanning] = useState(false);
  const [filled, setFilled] = useState(0);
  const fillIn = (m: Meeting, at: Date) => {
    setTitle(m.title ?? '');
    setWhen(new Date(at.getTime() - at.getTimezoneOffset() * 60_000).toISOString().slice(0, 16));
    setMode(m.mode);
    setLocation(m.location ?? '');
    setPlanning(true);
    setFilled((n) => n + 1);
  };
  useEffect(() => {
    if (!planning) return;
    form.current?.scrollIntoView({ block: 'nearest', behavior: scrollMotion() });
    form.current?.querySelector('input')?.focus({ preventScroll: true });
  }, [planning, filled]);
  const stop = () => {
    setChanging(null);
    setPlanning(false);
    setTitle('');
    setWhen('');
    setLocation('');
  };
  const startChange = (m: Meeting) => { setChanging(m); fillIn(m, new Date(m.when)); };
  const record = useMemo(() => db.meetings
    .filter((m) => m.pairing_id === pairingId)
    .map((m) => ({
      id: m.id, title: m.title, startsAt: m.when, mode: m.mode,
      status: m.status === 'scheduled' ? 'confirmed' as const : m.status,
      byName: m.answer_name, at: m.answered_at, note: m.answer_note,
    })), [db.meetings, pairingId]);

  // What this pair used before, offered back; one deleted from it is offered nowhere.
  const past = useMemo(() => db.meetings
    .filter((m) => m.pairing_id === pairingId)
    .map((m) => ({ title: m.title, startsAt: m.when, mode: m.mode, location: m.location })), [db.meetings, pairingId]);
  const used = useUsedBefore(past, mode, pairingId);
  const history = useMemo(() => {
    const seen = new Set<string>();
    return used.kept
      .filter((m) => m.mode === 'in_person' && (m.location ?? '').trim())
      .sort((a, b) => b.startsAt.localeCompare(a.startsAt))
      .map((m) => (m.location as string).trim())
      .filter((v) => { const k = v.toLowerCase(); if (seen.has(k)) return false; seen.add(k); return true; })
      .slice(0, 8);
  }, [used.kept]);

  const upcoming = db.meetings
    .filter(
      (m) =>
        m.pairing_id === pairingId &&
        m.status === 'scheduled' &&
        new Date(m.when).getTime() > Date.now() - 60 * 60 * 1000,
    )
    .sort((a, b) => a.when.localeCompare(b.when));

  const schedule = () => {
    if (!when) return;
    scheduleMeeting(pairingId, {
      title,
      when: new Date(when).toISOString(),
      mode,
      location: location.trim() || undefined,
    });
    // A CHANGE IS KEPT AS A MOVE: the old one is called off with a note saying
    // where it went, as the live app does, so the record shows it moved.
    if (changing) {
      const at = new Date(when).toLocaleString([], { weekday: 'short', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
      cancelMeeting(changing.id, `Moved to ${at}.`);
    }
    stop();
  };
  // The one to repeat a week on: the latest arranged, or the latest kept.
  const last = db.meetings
    .filter((m) => m.pairing_id === pairingId && (m.status === 'scheduled' || m.status === 'done'))
    .sort((a, b) => b.when.localeCompare(a.when))[0];

  return (
    <Card className="p-5">
      <h2 className="mb-1 text-xl font-bold text-navy">📅 Meetings</h2>
      <p className="mb-4 text-sm text-gray-500">
        Book a call or an in-person study time. You’ll both be notified.
      </p>

      {!changing && (
        <AfterMeeting
          meetings={record}
          onMark={markMeeting}
          onAgain={(id, at) => { const m = db.meetings.find((x) => x.id === id); if (m) fillIn(m, at); }}
        />
      )}
      <div className="mt-4 space-y-2">
        {upcoming.length === 0 ? (
          <p className="text-gray-500">No meetings scheduled yet.</p>
        ) : (
          upcoming.map((m, i) => {
            const d = new Date(m.when);
            const soon = d.getTime() - Date.now() < 24 * 60 * 60 * 1000;
            return (
              <div
                key={m.id}
                data-meeting-next={i === 0 || undefined}
                className={`flex flex-wrap items-start gap-3 rounded-xl bg-gray-50 px-4 py-3 ${i === 0 ? 'ring-2 ring-teal-700' : ''}`}
              >
                {i === 0 && <p className="w-full text-xl font-extrabold leading-snug text-navy">{dayWords(m.when)}</p>}
                <span className="text-2xl" aria-hidden>
                  {m.mode === 'in_person' ? '📍' : '📞'}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="min-w-0 break-words font-semibold text-navy">
                      {m.title || 'A time together'}
                    </p>
                    {soon && i > 0 && (
                      <span className="shrink-0 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-800">
                        Soon
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-gray-500">
                    {d.toLocaleString([], {
                      weekday: 'short',
                      month: 'short',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                    {m.mode === 'in_person' ? '' : ' · Online'}
                  </p>
                  {/* The place on lines of its own: its name, then where it is,
                      rather than run on after the date where nobody reads it. */}
                  {m.mode === 'in_person' && m.location && (() => {
                    const words = hasLink(m.location) ? wordsBesideLink(m.location) || 'Pinned place' : m.location;
                    const [name, ...rest] = words.split(', ');
                    return (
                      <div className="mt-1" data-meeting-place="">
                        <p className="break-words font-semibold leading-snug text-navy">{name}</p>
                        {rest.length > 0 && <p className="break-words text-sm leading-snug text-gray-600">{rest.join(', ')}</p>}
                      </div>
                    );
                  })()}
                  {m.mode === 'online' && joinUrl('online', m.location) && (
                    <a
                      href={joinUrl('online', m.location)!}
                      target="_blank"
                      rel="noopener noreferrer"
                      data-meeting-join
                      className="tap-sm mt-1 inline-flex items-center rounded-lg bg-navy px-3 text-sm font-semibold text-white"
                    >
                      {joinLabel(joinUrl('online', m.location)!)}
                    </a>
                  )}
                  {m.mode === 'in_person' && mapsUrl(m.location) && (
                    <a
                      href={mapsUrl(m.location)!}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-1 inline-flex items-center gap-1 rounded-lg bg-white px-3 py-1.5 text-sm font-semibold text-navy ring-1 ring-black/5 hover:bg-gray-100"
                    >
                      <span aria-hidden>🗺️</span> {placeLabel(mapsUrl(m.location)!)}
                    </a>
                  )}
                </div>
                <div className="-mt-1 w-full">
                  <AddToCalendar on appointment={{ id: m.id, title: m.title, startsAt: m.when, mode: m.mode, location: m.location }} />
                </div>
                <div className="flex w-full flex-wrap items-center gap-x-5">
                  {callTime(m.when) && (
                    <CallInstead otherId={other?.id ?? ''} name={other?.full_name ?? 'them'} pairingId={pairingId} explorer="sample"
                      label={m.mode === 'online' && !joinUrl('online', m.location) ? 'Call now' : 'Call instead?'}
                      className="tap-sm rounded-xl bg-white px-4 text-sm font-bold text-navy ring-1 ring-navy/20" />
                  )}
                  <button
                    onClick={() => startChange(m)}
                    data-meeting-change
                    className="tap-sm text-sm font-semibold text-navy underline underline-offset-2"
                  >
                    Change
                  </button>
                  <button
                    onClick={() => cancelMeeting(m.id)}
                    className="tap-sm text-sm font-semibold text-gray-600 underline underline-offset-2"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Behind one button, so the card opens on what comes next. */}
      {!planning ? (
        <PlanTime
          again={last && weekOn(last.when)}
          onPlan={() => setPlanning(true)}
          onAgain={() => { if (last) { setChanging(null); fillIn(last, weekOn(last.when)); } }}
        />
      ) : (
      <div ref={form} className="mt-4 grid grid-cols-1 gap-2 rounded-xl bg-gray-50 p-3 sm:grid-cols-2">
        <label className="block text-sm font-semibold text-navy sm:col-span-2">What is it about?
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Bible study, prayer, a visit"
          className="tap mt-1 w-full min-w-0 rounded-xl bg-white px-4 text-lg font-normal outline-none ring-1 ring-black/5 focus:ring-2 focus:ring-gold"
        /></label>
        <label className="block text-sm font-semibold text-navy">When
        <input
          type="datetime-local"
          value={when}
          onChange={(e) => setWhen(e.target.value)}
          className="tap mt-1 w-full min-w-0 rounded-xl bg-white px-3 text-base font-normal ring-1 ring-black/5"
        /></label>
        {/* TWO BUTTONS, NOT A DROPDOWN, matching the live screen. The select
            defaulted to Online and said so whether or not anybody had looked at
            it, so the place field, which exists only for the other choice, was
            never reached: .
            Two buttons show both choices at once. */}
        <div className="grid grid-cols-2 items-end gap-2" role="group" aria-label="Online or in person">
          {([['online', '💻 Online'], ['in_person', '📍 In person']] as const).map(([m, label]) => (
            <button
              key={m}
              type="button"
              onClick={() => { setMode(m); setLocation(''); }}
              aria-pressed={mode === m}
              className={`tap-sm rounded-xl px-3 py-2.5 text-sm font-bold ${
                mode === m ? 'bg-navy text-white' : 'bg-gray-100 text-navy hover:bg-gray-200'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        {mode === 'online' && (
          <div className="sm:col-span-2">
            <UsedBefore list={used.list} value={location} onPick={setLocation} onForget={used.forget} />
            <label className="block text-sm font-semibold text-navy">Link to join the call (optional)
            <input
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              inputMode="url"
              placeholder="https://zoom.us/j/1234567890"
              className="tap mt-1 font-normal w-full min-w-0 rounded-xl bg-white px-4 text-base outline-none ring-1 ring-black/5 focus:ring-2 focus:ring-gold"
            /></label>
          </div>
        )}
        {mode === 'in_person' && (
          <div className="sm:col-span-2">
            <UsedBefore list={used.list} value={location} onPick={setLocation} onForget={used.forget} />
            {/* The same place box as the live app. Here it searches a short list
                of sample landmarks, because the sample app talks to nothing. */}
            <PlaceSearch
              value={location}
              onChange={setLocation}
              search={searchSamplePlaces}
              history={history}
              source="sample"
              hint={<>Type a place, then tap the right one. Try &ldquo;cathedral&rdquo;.</>}
            />
          </div>
        )}
        <div className="sm:col-span-2">
          {/* An in-person meeting with no place is a time and nothing else. */}
          <Button
            variant="gold"
            disabled={!when || (mode === 'in_person' && !location.trim())}
            onClick={schedule}
          >
            {changing ? 'Send the change' : 'Schedule'}
          </Button>
          <button type="button" onClick={stop}
            className="tap-sm ml-3 px-2 text-sm font-semibold text-gray-600 underline">
            {changing ? 'Keep it as it was' : 'Not now'}
          </button>
        </div>
      </div>
      )}

      {/* THE APPOINTMENT RECORD, the same as the live app's (MeetingRecord.tsx). */}
      <MeetingRecord
        meetings={record}
        onMark={markMeeting}
      />
    </Card>
  );
}
