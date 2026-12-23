'use client';

// The full player: a record player (or a video's picture), the transport, and
// underneath it, in tabs, the things you choose from. Its parts are the rail's
// own (components/PlayerBar.tsx), and both drive the same element.

import { useChosenLook } from '@/components/UiTheme';
import { isFreshLook } from '@/lib/ui-themes';
import { useState } from 'react';
import { AMBIENCE, AMBIENCE_GROUPS, usePlayer, type Track } from '@/lib/player';
import { usePlayerLists } from '@/lib/player-lists';
import { humanSize, type MediaMeta } from '@/lib/localMedia';
import { Button, Card } from '@/components/ui';
import { inkOn, type RoomTheme } from '@/lib/room-theme';
import { CloseGlyph } from '@/components/Glyph';
import { Credit, Scrubber, TAB_LABEL, Transport, useVault, VideoStage, Volume, type Tab } from '@/components/PlayerBar';

/** A colour for each record's label, the same one every time. */
const LABELS = ['var(--coral)', 'var(--lemon)', 'var(--mint)', 'var(--sky)', 'var(--lilac)', 'var(--peach)'];
const labelOf = (id: string) => LABELS[[...id].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7) % LABELS.length];

/** The record and its arm. Drawn only: every control is beside it. */
function Turntable() {
  const player = usePlayer();
  if (!player) return null;
  const { current, playing, position, duration } = player;
  // Off the record at rest; from its edge to its label as the track goes on.
  const arm = !current ? 0 : 17 + 21 * (duration > 0 && !current.noise ? Math.min(1, position / duration) : 0.3);
  return (
    <svg viewBox="0 0 240 200" className="turntable" data-turning={playing ? '' : undefined} aria-hidden focusable="false">
      <g className="turntable-record">
        <circle cx="100" cy="100" r="92" fill="#0b1226" />
        {[80, 68, 56, 44].map((r) => <circle key={r} cx="100" cy="100" r={r} fill="none" stroke="#33426f" strokeWidth="1.5" />)}
        <path d="M100 20a80 80 0 0 1 69 40M100 180a80 80 0 0 1-69-40" fill="none" stroke="#5d6b96" strokeWidth="5" strokeLinecap="round" />
        <circle cx="100" cy="100" r="33" fill={current ? labelOf(current.id) : 'var(--lemon)'} />
        <path d="M94 113V88l18-4v25" fill="none" stroke="var(--deep)" strokeWidth="4" strokeLinejoin="round" />
        <ellipse cx="89" cy="113" rx="6" ry="4.5" fill="var(--deep)" /><ellipse cx="107" cy="109" rx="6" ry="4.5" fill="var(--deep)" />
      </g>
      <circle cx="214" cy="34" r="15" fill="#33426f" />
      <g className="turntable-arm" style={{ rotate: `${arm}deg` }}>
        <path d="M214 34v104l-8 18" fill="none" stroke="#ffffff" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="196" y="150" width="15" height="22" rx="4" fill="var(--coral)" transform="rotate(24 203 161)" />
      </g>
      <circle cx="214" cy="34" r="7" fill="#ffffff" />
    </svg>
  );
}

/**
 * The full player, and the only place it is drawn.
 *
 * WHY THE VAULT COMES FIRST. The tabs used to open on Ambience, which is the
 * one thing on this panel nobody had to go and get. Somebody who has saved
 * eight files to their phone opened the player and was offered rainfall. Your
 * own files are the reason you came; generated hush is the fallback.
 *
 * BLOB URLS ARE MADE ON PRESS AND NEVER REVOKED, and that is deliberate rather
 * than an oversight. components/MediaPlayer revokes on unmount, which is right
 * there because the element it feeds dies with the component. This player
 * outlives the page — the provider is in the root layout precisely so a track
 * keeps running while you walk back to your room — so revoking on unmount would
 * cut the sound off at the exact moment the design promises it will not. One
 * URL per file actually played, held for the session, is the cost of that.
 */
export function PlayerPanel({
  vault = [],
  theme,
  onAddMedia,
  onVaultChanged,
}: {
  /** The person's own files, saved on this device. Empty everywhere but /library. */
  vault?: MediaMeta[];
  theme?: RoomTheme;
  /** Sends somebody with an empty vault to the upload control on the page. */
  onAddMedia?: () => void;
  /**
   * Told when a file is deleted from here.
   *
   * The page that supplied `vault` owns that list, so this player cannot
   * refresh it: without this, deleting a file removes it from the device and
   * leaves it on screen until a reload.
   */
  onVaultChanged?: () => void;
}) {
  const player = usePlayer();
  const lists = usePlayerLists();
  // Same hook the rail uses, so both sizes read one list and share one object
  // URL per file rather than making a second copy of every track.
  const shelf = useVault(vault, onVaultChanged);
  // ALWAYS OPENS ON THE VAULT, even when the vault is empty. Opening on
  // Ambience when there is nothing saved hides the existence of the vault from
  // exactly the person who has not used it yet; its empty state is the thing
  // that explains what it is and carries the button that fills it.
  const [tab, setTab] = useState<Tab>('vault');
  const [newName, setNewName] = useState('');
  const [openList, setOpenList] = useState('');
  const [find, setFind] = useState('');
  const look = useChosenLook();
  const [dropping, setDropping] = useState('');
  if (!player) return null;
  const { current, playing, play } = player;

  const accent = theme?.accent ?? '#1E2A4A';
  // The look's gold (--look-gold), as a hex: the bar works out the ink on it.
  const gold = isFreshLook(look) ? '#e8b84b' : '#ffd23f';

  const playableVault = shelf.playable;
  const needle = find.trim().toLowerCase();
  const foundVault = needle
    ? playableVault.filter((m) => m.title.toLowerCase().includes(needle))
    : playableVault;

  // Everything the player can reach, so a playlist can hold ambience and your
  // own recordings side by side. Somebody wanting rainfall behind a sermon
  // should not need two players to do it.
  const everything = [...AMBIENCE, ...shelf.opened];
  const byId = new Map(everything.map((t) => [t.id, t]));
  const tracksOf = (ids: string[]) =>
    ids.map((id) => byId.get(id)).filter((t): t is Track => Boolean(t));

  return (
    <div className="record-player">
      {/* A RECORD PLAYER, in the Music room's colours (22 December 2026). The
          record turns while there is sound and stops when there is none, and the
          arm crosses it as the track goes on: how far along it is, seen from
          across a room. A video shows its picture here instead. */}
      <section className="stage deck" aria-label="Beacon media player">
        <div className="deck-table">
          {player.hasVideo ? <VideoStage /> : <Turntable />}
        </div>
        <div className="deck-side">
          <h2 className="text-sm font-bold text-white/75">Beacon media player</h2>
          <p className="deck-title" data-deck-title>{current ? current.title : 'Put something on'}</p>
          <p className="text-sm text-white/75">
            {current ? (playing ? 'Playing' : 'Paused') : 'Press play for a calming sound, or choose your own below.'}
          </p>
          <div className="mt-3"><Scrubber accent={gold} stage /></div>
          <div className="mt-2 flex justify-center"><Transport accent={gold} stage /></div>
          <div className="mt-3 flex items-center justify-between gap-3"><Volume accent={gold} /><Credit className="text-white" /></div>
        </div>
      </section>
      <Card className="p-5">
      <div className="mt-4 grid grid-cols-3 gap-2">
        {(['vault', 'playlists', 'ambience'] as Tab[]).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            aria-pressed={tab === t}
            className={`tap-sm rounded-xl px-3 py-2 text-sm font-bold ${
              tab === t ? '' : 'bg-gray-100 text-navy hover:bg-gray-200'
            }`}
            // The writing the accent can carry: white on Classic's deep
            // accents, dark ink on a light one (6 October 2026: white on
            // Warm Office's gold read 3.0:1, and on Focus's light blue 1.6:1).
            style={tab === t ? { backgroundColor: accent, color: inkOn(accent) } : undefined}
          >
            {TAB_LABEL[t]}
          </button>
        ))}
      </div>

      {/* YOUR OWN FILES. Searchable because a vault worth having is a vault too
          long to scroll, and the name you remember is the fastest way in. */}
      {tab === 'vault' && (
        <div className="mt-3 space-y-2">
          <input
            value={find}
            onChange={(e) => setFind(e.target.value)}
            placeholder="Search your media…"
            aria-label="Search your media"
            className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm"
          />

          {playableVault.length === 0 ? (
            <div className="rounded-xl bg-gray-50 p-3 text-sm text-gray-500">
              <p>Your vault is empty. Save music or video below and it plays here.</p>
              <p className="mt-1">Your files stay on this device and are never uploaded.</p>
              {onAddMedia && (
                <button
                  type="button"
                  onClick={onAddMedia}
                  className="tap mt-2 inline-flex items-center justify-center gap-2 rounded-xl px-5 text-lg font-semibold"
                  style={{ backgroundColor: accent, color: inkOn(accent) }}
                >
                  ⬆️ Save music or video
                </button>
              )}
            </div>
          ) : foundVault.length === 0 ? (
            <p className="rounded-xl bg-gray-50 p-3 text-sm text-gray-500">
              Nothing in your vault matches “{find.trim()}”.
            </p>
          ) : (
            <div className="space-y-1.5">
              {foundVault.map((m) => {
                const on = current?.id === m.id;
                return (
                  <div
                    key={m.id}
                    className={`flex items-center gap-2 rounded-xl ${on ? 'bg-gray-100' : 'hover:bg-gray-50'}`}
                  >
                    <button
                      type="button"
                      onClick={() => void shelf.open(m, play)}
                      className="flex min-w-0 flex-1 items-center gap-3 px-3 py-2.5 text-left"
                    >
                      <span aria-hidden className="text-lg">{m.type === 'video' ? '🎬' : '🎵'}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold text-navy">
                          {m.title}
                        </span>
                        <span className="block text-xs text-gray-500">{humanSize(m.size)}</span>
                      </span>
                      {shelf.opening === m.id && <span className="text-xs text-gray-500">Opening…</span>}
                      {on && playing && (
                        <span className="text-xs font-bold" style={{ color: accent }}>Playing</span>
                      )}
                    </button>
                    {/* Two taps, and the second one names what happens. The file
                        lives on this device and nowhere else: nothing restores
                        it. See the rail's copy of this for the longer note. */}
                    {dropping === m.id ? (
                      <button
                        type="button"
                        onClick={() => { setDropping(''); void shelf.remove(m, player.stop); }}
                        className="shrink-0 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-bold text-white"
                      >
                        Delete for good
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setDropping(m.id)}
                        aria-label={`Remove ${m.title} from this device`}
                        className="shrink-0 px-3 py-1.5 text-sm text-gray-500 hover:text-red-700"
                      >
                        <CloseGlyph size={16} />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* PLAYLISTS. Kept on this device, never uploaded: what somebody listens
          to while they read is nobody else's business, and a church database is
          a place other people can see. */}
      {tab === 'playlists' && (
        <div className="mt-3 space-y-2">
          <div className="flex flex-wrap gap-2">
            <input
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Name a playlist, for example Sabbath study"
              className="min-w-0 flex-1 rounded-xl border border-gray-300 px-3 py-2 text-sm"
            />
            <Button
              variant="ghost"
              disabled={!newName.trim()}
              onClick={() => {
                // Seeded with whatever is playing, because the moment somebody
                // wants a playlist is usually while listening to something.
                lists.create(newName, current ? [current.id] : []);
                setNewName('');
              }}
            >
              Create
            </Button>
          </div>

          {lists.lists.length === 0 && (
            <p className="rounded-xl bg-gray-50 p-3 text-sm text-gray-500">
              No playlists yet. Name one above, then use <strong>Add to playlist</strong>
              {' '}on any track.
            </p>
          )}

          {lists.lists.map((list) => {
            const tracks = tracksOf(list.trackIds);
            const open = openList === list.id;
            return (
              <div key={list.id} className="rounded-xl bg-gray-50 p-3">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setOpenList(open ? '' : list.id)}
                    className="flex-1 text-left font-semibold text-navy underline underline-offset-2"
                  >
                    {list.name}
                  </button>
                  <span className="text-xs text-gray-500">
                    {tracks.length} {tracks.length === 1 ? 'track' : 'tracks'}
                  </span>
                  <Button
                    disabled={tracks.length === 0}
                    onClick={() => play(tracks[0], tracks)}
                  >
                    Play
                  </Button>
                  <button
                    type="button"
                    onClick={() => lists.remove(list.id)}
                    className="text-xs font-semibold text-red-700 underline"
                  >
                    Delete
                  </button>
                </div>
                {open && (
                  <ul className="mt-2 space-y-1">
                    {tracks.length === 0 && (
                      <li className="text-sm text-gray-500">
                        {/* A saved playlist can name a file that has not been
                            opened yet this session, so it has no URL to play.
                            Saying that beats an empty list that looks broken. */}
                        Nothing in here yet, or its tracks have not been opened
                        from the Vault yet this session.
                      </li>
                    )}
                    {tracks.map((t) => (
                      <li key={t.id} className="flex items-center gap-2 text-sm">
                        <button
                          type="button"
                          onClick={() => play(t, tracks)}
                          className="min-w-0 flex-1 truncate text-left font-semibold text-navy"
                        >
                          {t.icon ?? '🎵'} {t.title}
                        </button>
                        <button
                          type="button"
                          onClick={() => lists.removeFrom(list.id, t.id)}
                          className="text-xs font-semibold text-red-700 underline"
                        >
                          Remove
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            );
          })}
        </div>
      )}

      {tab === 'ambience' && (
        <div className="mt-3 space-y-3">
          {/* TWO GROUPS, NOT ONE LIST. "Some of it are not pleasing" -- and it
              was one flat list of five, so the sound built to cut through a
              conversation sat beside the one built to read to, with nothing
              between them. The heading and the note under it are the whole
              fix: somebody who wants quiet can now see which half to stay in,
              and somebody who wants masking can find it deliberately. */}
          {AMBIENCE_GROUPS.map((group) => (
            <div key={group.kind}>
              <p className="text-xs font-bold uppercase tracking-[0.12em] text-gray-500">
                {group.heading}
              </p>
              <p className="mt-0.5 text-xs leading-snug text-gray-500">{group.note}</p>
              <div className="sleeves mt-1.5">
                {group.tracks.map((track) => {
                  const on = current?.id === track.id;
                  return (
                    <button
                      key={track.id}
                      type="button"
                      onClick={() => play(track, AMBIENCE)}
                      className={`flex w-full items-start gap-3 rounded-xl px-3 py-2.5 text-left ${
                        on ? 'bg-gray-100' : 'hover:bg-gray-50'
                      }`}
                    >
                      <span aria-hidden className="pt-0.5 text-lg">{track.icon ?? '🎵'}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold text-navy">
                          {track.title}
                        </span>
                        {/* The line that says what it sounds like, which has
                            existed in lib/noise.ts since the day it was
                            written and has never been drawn anywhere. */}
                        {track.blurb && (
                          <span className="block text-xs leading-snug text-gray-500">
                            {track.blurb}
                          </span>
                        )}
                      </span>
                      {on && playing && (
                        <span className="shrink-0 text-xs font-bold" style={{ color: accent }}>
                          Playing
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
          {/* AMBIENCE IS GENERATED, and saying so is worth a line: somebody on a
              phone plan needs to know this costs them nothing and works with no
              signal. */}
          <p className="pt-1 text-xs text-gray-500">
            Made on your device as it plays. No download, no data, and it works
            with no signal.
          </p>
        </div>
      )}

      {/* ADD TO PLAYLIST, where the tracks are. A select rather than a menu: it
          is one tap on a phone and needs no dismiss logic. Drawn only when a
          playlist exists, so it never offers an empty list. */}
      {tab !== 'playlists' && lists.lists.length > 0 && current && (
        <label className="mt-3 flex flex-wrap items-center gap-2 rounded-xl bg-gray-50 p-2.5 text-sm">
          <span className="font-semibold text-navy">Add what is playing to</span>
          <select
            value=""
            onChange={(e) => { if (e.target.value) lists.addTo(e.target.value, current.id); }}
            className="rounded-xl border border-gray-300 px-2 py-1"
          >
            <option value="">Choose a playlist…</option>
            {lists.lists.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
          </select>
        </label>
      )}
    </Card>
    </div>
  );
}
