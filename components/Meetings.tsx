'use client';

import { scrollMotion } from '@/lib/motion';
import { useMemo, useRef, useState } from 'react';
import { useDemo } from '@/lib/demo/store';
import { Card, Button } from '@/components/ui';
import type { Meeting } from '@/lib/types';
import { PlaceSearch } from '@/components/PlaceSearch';
import { AfterMeeting } from '@/components/AfterMeeting';
import { AddToCalendar } from '@/components/AddToCalendar';
import { UsedBefore } from '@/components/UsedBefore';
import { usedBefore } from '@/lib/used-before';
import { MeetingRecord } from '@/components/MeetingRecord';
import { searchSamplePlaces } from '@/lib/demo/sample-places';
import { hasLink, joinLabel, joinUrl, placeLabel, placeUrl, wordsBesideLink } from '@/lib/live/meeting-link';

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
  const { db, scheduleMeeting, cancelMeeting, markMeeting } = useDemo();
  const [title, setTitle] = useState('');
  const [when, setWhen] = useState('');
  const [mode, setMode] = useState<Meeting['mode']>('online');
  const [location, setLocation] = useState('');
  // Change an appointment: the form fills with it, and sending books the new
  // time and calls the old one off, as the live app does (LiveMeetings.tsx).
  const [changing, setChanging] = useState<Meeting | null>(null);
  const form = useRef<HTMLDivElement>(null);
  const fillIn = (m: Meeting, at: Date) => {
    setTitle(m.title ?? '');
    setWhen(new Date(at.getTime() - at.getTimezoneOffset() * 60_000).toISOString().slice(0, 16));
    setMode(m.mode);
    setLocation(m.location ?? '');
    form.current?.scrollIntoView({ block: 'center', behavior: scrollMotion() });
    form.current?.querySelector('input')?.focus({ preventScroll: true });
  };
  const startChange = (m: Meeting) => { setChanging(m); fillIn(m, new Date(m.when)); };
  const record = useMemo(() => db.meetings
    .filter((m) => m.pairing_id === pairingId)
    .map((m) => ({
      id: m.id, title: m.title, startsAt: m.when, mode: m.mode,
      status: m.status === 'scheduled' ? 'confirmed' as const : m.status,
      byName: m.answer_name, at: m.answered_at, note: m.answer_note,
    })), [db.meetings, pairingId]);

  // Places this pair met before, most recent first, offered back as you type.
  const history = useMemo(() => {
    const seen = new Set<string>();
    return db.meetings
      .filter((m) => m.pairing_id === pairingId && m.mode === 'in_person' && (m.location ?? '').trim())
      .sort((a, b) => b.when.localeCompare(a.when))
      .map((m) => (m.location as string).trim())
      .filter((v) => { const k = v.toLowerCase(); if (seen.has(k)) return false; seen.add(k); return true; })
      .slice(0, 8);
  }, [db.meetings, pairingId]);

  const before = useMemo(() => usedBefore(db.meetings
    .filter((m) => m.pairing_id === pairingId)
    .map((m) => ({ title: m.title, startsAt: m.when, mode: m.mode, location: m.location })), mode), [db.meetings, pairingId, mode]);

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
    setChanging(null);
    setTitle('');
    setWhen('');
    setLocation('');
  };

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
      <div ref={form} className="mt-4 grid grid-cols-1 gap-2 rounded-xl bg-gray-50 p-3 sm:grid-cols-2">
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="What’s it about?"
          aria-label="What it is about"
          className="tap w-full min-w-0 rounded-xl bg-white px-4 text-lg outline-none ring-1 ring-black/5 focus:ring-2 focus:ring-gold sm:col-span-2"
        />
        <input
          type="datetime-local"
          value={when}
          onChange={(e) => setWhen(e.target.value)}
          className="tap w-full min-w-0 rounded-xl bg-white px-3 text-base ring-1 ring-black/5"
          aria-label="Date and time"
        />
        {/* TWO BUTTONS, NOT A DROPDOWN, matching the live screen. The select
            defaulted to Online and said so whether or not anybody had looked at
            it, so the place field, which exists only for the other choice, was
            never reached: .
            Two buttons show both choices at once. */}
        <div className="grid grid-cols-2 gap-2" role="group" aria-label="Online or in person">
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
            <UsedBefore list={before} value={location} onPick={setLocation} />
            <input
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              inputMode="url"
              placeholder="Link to join (optional)"
              aria-label="Link to join the call"
              className="tap w-full min-w-0 rounded-xl bg-white px-4 text-base outline-none ring-1 ring-black/5 focus:ring-2 focus:ring-gold"
            />
          </div>
        )}
        {mode === 'in_person' && (
          <div className="sm:col-span-2">
            <UsedBefore list={before} value={location} onPick={setLocation} />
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
          {changing && (
            <button type="button" onClick={() => { setChanging(null); setTitle(''); setWhen(''); setLocation(''); }}
              className="tap-sm ml-3 px-2 text-sm font-semibold text-gray-600 underline">
              Keep it as it was
            </button>
          )}
        </div>
      </div>

      <div className="mt-4 space-y-2">
        {upcoming.length === 0 ? (
          <p className="text-gray-500">No meetings scheduled yet.</p>
        ) : (
          upcoming.map((m) => {
            const d = new Date(m.when);
            const soon = d.getTime() - Date.now() < 24 * 60 * 60 * 1000;
            return (
              <div
                key={m.id}
                className="flex flex-wrap items-start gap-3 rounded-xl bg-gray-50 px-4 py-3"
              >
                <span className="text-2xl" aria-hidden>
                  {m.mode === 'in_person' ? '📍' : '📞'}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="min-w-0 truncate font-semibold text-navy">
                      {m.title}
                    </p>
                    {soon && (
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
                <div className="flex shrink-0 flex-col items-end gap-1 self-start">
                  <button
                    onClick={() => startChange(m)}
                    data-meeting-change
                    className="text-sm font-semibold text-navy underline"
                  >
                    Change
                  </button>
                  <button
                    onClick={() => cancelMeeting(m.id)}
                    className="text-sm font-semibold text-gray-500 underline"
                  >
                    Cancel
                  </button>
                </div>
                <div className="-mt-1 w-full">
                  <AddToCalendar on appointment={{ id: m.id, title: m.title, startsAt: m.when, mode: m.mode, location: m.location }} />
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* THE APPOINTMENT RECORD, the same as the live app's (MeetingRecord.tsx). */}
      <MeetingRecord
        meetings={record}
        onMark={markMeeting}
      />
    </Card>
  );
}
