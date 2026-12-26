'use client';

import dynamic from 'next/dynamic';
import { DeskTuck } from '@/components/DeskDrawer';
import { useEffect, useRef, useState } from 'react';
import type { Role } from '@/lib/types';
import { roleLabel } from '@/lib/brand';
import { useRoom, type RoomTheme, type RoomPrefs } from '@/lib/room-theme';
import { PlayerStrip } from '@/components/PlayerBar';
import { Pocket } from '@/components/Pocket';
import Link from 'next/link';
import { UI_THEMES, saveUiTheme } from '@/lib/ui-themes';
import { useChosenLook } from '@/components/UiTheme';
import { useLocale } from '@/lib/i18n';
import { SIZES } from '@/lib/text-sizes';

// Loaded after the page, so no page waits for it.
const LiveCalendar = dynamic(() => import('@/components/MyCalendar').then((m) => m.LiveCalendar), { ssr: false });
const SampleCalendar = dynamic(() => import('@/components/MyCalendar').then((m) => m.SampleCalendar), { ssr: false });

// The room rails. railGroupsFor lists each role's rooms, which the Menu draws.
// RightRail is the personal desk (timer or work desk, pocket, player, a note
// to yourself, theme); it stacks under the page below `xl`. Counts arrive as
// props, so no database client is pulled into either shell's bundle.

export interface RailLink {
  href: string;
  label: string;
  icon: string;
  badge?: number;
  /** Still in beta: shown as a chip, which cannot be truncated away like a suffix. */
  beta?: boolean;
}

export interface RailGroup {
  title: string;
  links: RailLink[];
}

// What each role sees, in order: the job first, the person last.
export function railGroupsFor(
  role: Role,
  counts: {
    mail?: number;
    approvals?: number;
    seekers?: number;
    /** Unread release notes, or 1 when an update is waiting to be applied. */
    updates?: number;
  } = {},
  // The mail screen exists only in the sample church.
  opts: { mail?: boolean } = { mail: true },
): RailGroup[] {
  const personal: RailGroup = {
    title: 'You',
    links: [
      { href: '/profile', label: 'Profile', icon: '🪪' },
      ...(opts.mail
        ? [{ href: '/mail', label: 'Mail', icon: '✉️', badge: counts.mail }]
        : []),
      // Tutorial, What's New and Feedback live in Settings; the unread badge sits on Settings.
      { href: '/settings', label: 'Settings', icon: '⚙️', badge: counts.updates },
    ],
  };

  // Home leads every role's list.
  const home = { href: '/church', label: 'Home', icon: '🏠' };

  // Cases (Admin Reports): a room for leadership. Guides and Explorers reach
  // their own cases through Settings. No longer marked beta (owner, 20 October
  // 2026.
  const cases = { href: '/cases', label: 'Admin Reports', icon: '🛡️' };

  // The Office, for everyone but Explorers.
  const office = { href: '/office', label: 'Office', icon: '🗂️' };

  // My Files: the person's own media on their device. Nothing shared lands here.
  const myFiles = { href: '/library', label: 'My Files', icon: '📚' };

  // The Study Room: everybody's own, since 20 October 2026.
  const studyRoom = { href: '/study', label: 'Study Room', icon: '📖' };

  // This Sabbath: the church's shared program, readable offline.
  const thisSabbath = { href: '/sabbath', label: 'This Sabbath', icon: '🗓️' };

  // Music: player, playlists, tuner, conductor and pieces.
  const music = { href: '/music', label: 'Music', icon: '🎵' };

  if (role === 'ds') {
    return [
      {
        title: 'My Rooms',
        links: [
          home,
          { href: '/ds', label: 'My Journey', icon: '🎯' },
          thisSabbath,
          studyRoom,
          music,
          myFiles,
        ],
      },
      personal,
    ];
  }

  if (role === 'dm') {
    return [
      {
        title: 'My Rooms',
        links: [
          home,
          { href: '/dm', label: 'My Explorers', icon: '🤝', badge: counts.seekers },
          office,
          thisSabbath,
          studyRoom,
          music,
          myFiles,
        ],
      },
      personal,
    ];
  }

  // admin + executive
  return [
    {
      title: 'My Rooms',
      links: [
        home,
        { href: '/admin', label: 'Admin', icon: '🛡️', badge: counts.approvals },
        office,
        thisSabbath,
        studyRoom,
        music,
        myFiles,
        cases,
      ],
    },
    personal,
  ];
}

// The Menu draws these groups; there is no separate left rail.

// --- Right rail ---

export function RightRail({
  role,
  name,
  theme,
  themes,
  prefs,
  update,
  chosen,
  choose,
  today,
  desk,
  live = false,
}: {
  role: Role;
  name: string;
  theme: RoomTheme;
  themes: RoomTheme[];
  prefs: RoomPrefs;
  update: (p: Partial<RoomPrefs>) => void;
  /** The swatch that is on: Classic's palette, or under another look, that look's choice. */
  chosen: string;
  choose: (key: string) => void;
  today?: { label: string; value: string }[];
  /** Replaces the desk card: the live shell passes its own; the tutorial uses the simple list. */
  desk?: React.ReactNode;
  /** The church's own app: whose appointments the calendar draws. */
  live?: boolean;
}) {
  const Calendar = live ? LiveCalendar : SampleCalendar;
  const seeker = role === 'ds';

  // One instance at every width: below xl it stacks under the page (with the deep
  // bottom padding the floating controls need); from xl it is a sticky column
  // sized in globals.css (.desk-rail). Never duplicate it: FocusTimer owns a timer.
  return (
    <aside
      aria-label={seeker ? 'My room' : 'My office'}
      className="desk-rail compact-ui thin-scroll w-full space-y-3 pb-28 xl:sticky xl:w-72 xl:shrink-0 xl:overflow-y-auto"
    >
      <DeskTuck label={seeker ? 'My room' : 'My office'} />
      {/* First, so it is what opening the panel shows (components/CalendarCard.tsx). */}
      <Calendar theme={theme} inkOn={inkOn} />
      <RoomCard
        seeker={seeker}
        role={role}
        name={name}
        theme={theme}
        themes={themes}
        prefs={prefs}
        update={update}
        chosen={chosen}
        choose={choose}
      />

      {/* An Explorer gets the study timer; everyone else gets the desk. */}
      {seeker ? <FocusTimer theme={theme} /> : (desk ?? <TodayCard theme={theme} today={today} />)}

      {/* The pocket: shortcuts to the web apps somebody already uses. */}
      <Pocket theme={theme} />

      {/* The player strip; the audio element lives above every room, so it never stops on navigation. */}
      <PlayerStrip theme={theme} />

    </aside>
  );
}

function RoomCard({
  seeker,
  role,
  name,
  theme,
  themes,
  prefs,
  update,
  chosen,
  choose,
}: {
  seeker: boolean;
  role: Role;
  name: string;
  theme: RoomTheme;
  themes: RoomTheme[];
  prefs: RoomPrefs;
  update: (p: Partial<RoomPrefs>) => void;
  chosen: string;
  choose: (key: string) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(prefs.motto);

  useEffect(() => setDraft(prefs.motto), [prefs.motto]);

  return (
    <div
      className="rounded-2xl p-4"
      style={{ backgroundColor: theme.panel, border: `1px solid ${theme.line}` }}
    >
      <p
        className="text-[11px] font-bold uppercase tracking-wider"
        style={{ color: theme.inkSoft }}
      >
        {seeker ? 'My room' : 'My office'}
      </p>
      <p className="mt-0.5 truncate text-base font-extrabold" style={{ color: theme.ink }}>
        {name}
      </p>
      {roleLabel(role, role) && (
        <p className="text-xs" style={{ color: theme.inkSoft }}>
          {roleLabel(role, role)}
        </p>
      )}

      {/* A private note to yourself. */}
      <div className="mt-3">
        {editing ? (
          <div className="space-y-2">
            <textarea
              value={draft}
              onChange={(e) => setDraft(e.target.value.slice(0, 80))}
              rows={2}
              autoFocus
              placeholder={
                seeker ? 'A verse, or why you started…' : 'What matters this week…'
              }
              className="w-full min-w-0 resize-none rounded-lg px-2 py-1.5 text-sm outline-none"
              style={{
                backgroundColor: 'transparent',
                color: theme.ink,
                border: `1px solid ${theme.line}`,
              }}
            />
            <div className="flex gap-2">
              <button
                onClick={() => {
                  update({ motto: draft.trim() });
                  setEditing(false);
                }}
                className="h-10 rounded-lg px-4 text-sm font-bold text-white"
                style={{ backgroundColor: theme.accent }}
              >
                Save
              </button>
              <button
                onClick={() => {
                  setDraft(prefs.motto);
                  setEditing(false);
                }}
                className="h-10 rounded-lg px-4 text-sm font-semibold"
                style={{ color: theme.inkSoft }}
              >
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <button
            onClick={() => setEditing(true)}
            className="w-full rounded-lg px-2 py-2.5 text-left text-sm italic"
            style={{
              color: prefs.motto ? theme.ink : theme.inkSoft,
              border: `1px dashed ${theme.line}`,
            }}
          >
            {prefs.motto || (seeker ? '＋ Add a line for yourself' : '＋ Add a note')}
          </button>
        )}
      </div>

      {/* THE LOOK AND THE TEXT, within reach (16 November 2026). The same
          settings as Settings, General: changing one here changes it there.
          Anything weightier stays in Settings. */}
      <QuickLook theme={theme} />

      {/* Theme picker. */}
      <p
        className="mb-1.5 mt-4 text-[11px] font-bold uppercase tracking-wider"
        style={{ color: theme.inkSoft }}
      >
        {seeker ? 'Room' : 'Office'}
      </p>
      {/* Under another look, the first swatch is that look's colours (lib/room-theme.ts). */}
      <div className={`grid ${themes.length > 5 ? 'grid-cols-6' : 'grid-cols-5'} gap-1.5`} data-room-palettes>
        {themes.map((t) => {
          const on = t.key === chosen;
          return (
            <button
              key={t.key}
              onClick={() => choose(t.key)}
              title={`${t.label} · ${t.blurb}`}
              aria-label={t.label}
              aria-pressed={on}
              data-room-palette={t.key}
              className="h-10 rounded-lg"
              style={{
                background: t.swatch ?? t.bg,
                border: on ? `2px solid ${theme.accent}` : `1px solid ${theme.line}`,
                boxShadow: on ? `0 0 0 2px ${theme.panel}` : undefined,
              }}
            />
          );
        })}
      </div>
      <p className="mt-1.5 text-xs" style={{ color: theme.inkSoft }}>
        {theme.label} · {theme.blurb}
      </p>

      <QuickText theme={theme} />
      <Link href="/settings" className="tap-link mt-1 text-xs font-semibold underline underline-offset-4" style={{ color: theme.inkSoft }}>
        More in Settings
      </Link>
    </div>
  );
}

/** The app's look, as a row of named choices. */
function QuickLook({ theme }: { theme: RoomTheme }) {
  const look = useChosenLook();
  return (
    <div data-quick-look>
      <p className="mb-1.5 mt-4 text-[11px] font-bold uppercase tracking-wider" style={{ color: theme.inkSoft }}>Theme</p>
      <div role="radiogroup" aria-label="Theme" className="grid grid-cols-2 gap-1.5">
        {UI_THEMES.map((t) => {
          const on = look === t.id;
          return (
            <button key={t.id} type="button" role="radio" aria-checked={on} onClick={() => saveUiTheme(t.id)}
              data-quick-look-choice={t.id}
              className="h-10 truncate rounded-lg px-2 text-left text-xs font-semibold"
              style={{
                backgroundColor: on ? theme.accent : 'transparent',
                color: on ? inkOn(theme.accent) : theme.ink,
                border: `1px solid ${on ? theme.accent : theme.line}`,
              }}>
              {t.name}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/**
 * Black or white, whichever reads better on a room's accent. White on every
 * accent read at 3:1 on the amber rooms (reported 16 November 2026).
 */
function inkOn(colour: string): string {
  const hex = colour.trim().match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
  const parts = hex
    ? (hex[1].length === 3 ? hex[1].split('').map((c) => c + c) : hex[1].match(/../g)!).map((h) => parseInt(h, 16))
    : (colour.match(/\d+(\.\d+)?/g) ?? []).slice(0, 3).map(Number);
  if (parts.length < 3) return '#fff';
  const lin = (v: number) => { const x = v / 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; };
  const l = 0.2126 * lin(parts[0]) + 0.7152 * lin(parts[1]) + 0.0722 * lin(parts[2]);
  const onWhite = 1.05 / (l + 0.05);
  const onDark = (l + 0.05) / 0.0617; // #1a2233
  return onWhite >= onDark ? '#fff' : '#1a2233';
}

/** Text size, applied at once (Settings has the preview). */
function QuickText({ theme }: { theme: RoomTheme }) {
  const { t, scale, setScale } = useLocale();
  return (
    <div data-quick-text>
      <p className="mb-1.5 mt-4 text-[11px] font-bold uppercase tracking-wider" style={{ color: theme.inkSoft }}>Text size</p>
      <div role="radiogroup" aria-label="Text size" className="grid grid-cols-4 gap-1.5">
        {SIZES.map((sz) => {
          const on = Math.abs(scale - sz.scale) < 0.001;
          return (
            <button key={sz.key} type="button" role="radio" aria-checked={on} aria-label={t(sz.key)} title={t(sz.key)}
              onClick={() => setScale(sz.scale)} data-quick-text-size={sz.key}
              className="h-10 rounded-lg font-bold"
              style={{
                fontSize: `${0.75 + (sz.scale - 0.9) * 1.1}rem`,
                backgroundColor: on ? theme.accent : 'transparent',
                color: on ? inkOn(theme.accent) : theme.ink,
                border: `1px solid ${on ? theme.accent : theme.line}`,
              }}>
              A
            </button>
          );
        })}
      </div>
    </div>
  );
}

// A study timer.
function FocusTimer({ theme }: { theme: RoomTheme }) {
  const PRESETS = [15, 25, 45];
  const [mins, setMins] = useState(25);
  const [left, setLeft] = useState(25 * 60);
  const [running, setRunning] = useState(false);
  const [done, setDone] = useState(false);
  const tick = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (!running) return;
    tick.current = setInterval(() => {
      setLeft((s) => {
        if (s <= 1) {
          setRunning(false);
          setDone(true);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => {
      if (tick.current) clearInterval(tick.current);
    };
  }, [running]);

  const set = (m: number) => {
    setMins(m);
    setLeft(m * 60);
    setRunning(false);
    setDone(false);
  };

  const mm = String(Math.floor(left / 60)).padStart(2, '0');
  const ss = String(left % 60).padStart(2, '0');
  const pct = mins > 0 ? ((mins * 60 - left) / (mins * 60)) * 100 : 0;

  return (
    <div
      data-focus-timer
      className="rounded-2xl p-4"
      style={{ backgroundColor: theme.panel, border: `1px solid ${theme.line}` }}
    >
      <p
        className="text-[11px] font-bold uppercase tracking-wider"
        style={{ color: theme.inkSoft }}
      >
        Study time
      </p>

      <p
        className="mt-1 text-center text-4xl font-extrabold tabular-nums"
        style={{ color: done ? theme.accent : theme.ink }}
        aria-live="polite"
      >
        {mm}:{ss}
      </p>

      <div
        className="mt-2 h-1 overflow-hidden rounded-full"
        style={{ backgroundColor: theme.line }}
      >
        <div
          className="h-full rounded-full transition-[width] duration-1000 ease-linear"
          style={{ width: `${pct}%`, backgroundColor: theme.accent }}
        />
      </div>

      {done ? (
        <p className="mt-2 text-center text-sm font-semibold" style={{ color: theme.accent }}>
          ✓ Well done. Time's up.
        </p>
      ) : null}

      <div className="mt-3 flex gap-1.5">
        {PRESETS.map((m) => (
          <button
            key={m}
            onClick={() => set(m)}
            className="flex-1 rounded-lg py-1.5 text-xs font-semibold"
            style={{
              backgroundColor: m === mins ? theme.accent : 'transparent',
              color: m === mins ? inkOn(theme.accent) : theme.inkSoft,
              border: `1px solid ${m === mins ? theme.accent : theme.line}`,
            }}
          >
            {m}m
          </button>
        ))}
      </div>

      <div className="mt-2 flex gap-1.5">
        <button
          onClick={() => {
            setDone(false);
            setRunning((r) => !r);
          }}
          disabled={left === 0}
          className="flex-1 rounded-lg py-2 text-sm font-bold disabled:opacity-40"
          style={{ backgroundColor: theme.accent, color: inkOn(theme.accent) }}
        >
          {running ? 'Pause' : 'Start'}
        </button>
        <button
          onClick={() => set(mins)}
          className="rounded-lg px-3 py-2 text-sm font-semibold"
          style={{ color: theme.inkSoft, border: `1px solid ${theme.line}` }}
        >
          Reset
        </button>
      </div>
    </div>
  );
}

// The staff desk: what needs attention today.
function TodayCard({
  theme,
  today,
}: {
  theme: RoomTheme;
  today?: { label: string; value: string }[];
}) {
  const now = new Date();
  return (
    <div
      className="rounded-2xl p-4"
      style={{ backgroundColor: theme.panel, border: `1px solid ${theme.line}` }}
    >
      <p
        className="text-[11px] font-bold uppercase tracking-wider"
        style={{ color: theme.inkSoft }}
      >
        On the desk
      </p>
      <p className="mt-0.5 text-sm font-bold" style={{ color: theme.ink }}>
        {now.toLocaleDateString([], {
          weekday: 'long',
          day: 'numeric',
          month: 'long',
        })}
      </p>

      {today && today.length > 0 ? (
        <div className="mt-3 space-y-2">
          {today.map((t) => (
            <div key={t.label} className="flex items-baseline justify-between gap-2">
              <span className="truncate text-sm" style={{ color: theme.inkSoft }}>
                {t.label}
              </span>
              <span className="text-lg font-extrabold" style={{ color: theme.ink }}>
                {t.value}
              </span>
            </div>
          ))}
        </div>
      ) : (
        <p className="mt-3 text-sm" style={{ color: theme.inkSoft }}>
          Nothing waiting. A good place to be.
        </p>
      )}
    </div>
  );
}

export { useRoom };
