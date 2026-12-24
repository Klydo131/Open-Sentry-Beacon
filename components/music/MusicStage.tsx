'use client';

// The way into each part of the Music room: six bright tiles, each with a thing
// that moves as the real one does while it is in use: the record turns, the
// fork rings, the baton beats. Asked for on 22 December 2026, in place of a
// list of folders: something alive, that nobody has to read.
//
// It is still six buttons with their names under them, in the order and with
// the ids every link into the room uses (?room=tuner).

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useTutorialMode } from '@/lib/tutorial';
import { dealIn, hop } from '@/lib/music/sparks';
import { isInstalledPhone, keepUpright, keptUpright, turnBack, turnTo, type Way } from '@/lib/music/sideways';

const INK = 'var(--deep)';

const THINGS: { id: string; label: string; about: string; tile: string; picture: React.ReactNode }[] = [
  {
    id: 'listen', label: 'Listen', about: 'your music and calming sounds', tile: 'var(--coral)',
    picture: (
      <>
        <g className="turns"><circle cx="29" cy="30" r="25" fill={INK} /><path d="M29 11a19 19 0 0 1 19 19M29 49a19 19 0 0 1-19-19" fill="none" stroke="#5d6b96" strokeWidth="2" strokeLinecap="round" /><circle cx="29" cy="30" r="9" fill="var(--lemon)" /><circle cx="29" cy="30" r="2.5" fill={INK} /></g>
        <path d="M57 6v24l-10 9" stroke="#ffffff" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" fill="none" /><circle cx="57" cy="7" r="5" fill="#ffffff" />
      </>
    ),
  },
  {
    id: 'learn', label: 'Learn', about: 'lessons, hymns and games', tile: 'var(--lemon)',
    picture: (
      <>
        <rect x="5" y="16" width="15" height="40" rx="4" fill={INK} /><path d="M10 24h5M10 48h5" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" />
        <g className="tips"><rect x="22" y="8" width="17" height="48" rx="4" fill="#ffffff" /><path d="M33 22v14" stroke={INK} strokeWidth="3" strokeLinecap="round" /><ellipse cx="30" cy="37" rx="4.5" ry="3.5" fill={INK} /></g>
        <rect x="44" y="16" width="14" height="40" rx="4" fill="#ff7a66" transform="rotate(-9 51 56)" />
      </>
    ),
  },
  {
    id: 'tuner', label: 'Tuner', about: 'am I in tune?', tile: 'var(--mint)',
    picture: (
      <>
        <g className="rings"><path d="M22 6v17a10 10 0 0 0 20 0V6M32 33v20" fill="none" stroke={INK} strokeWidth="8" strokeLinecap="round" /></g>
        <g className="waves" fill="none" stroke="#ffffff" strokeWidth="4" strokeLinecap="round"><path d="M12 9c-3 5-3 10 0 15M52 9c3 5 3 10 0 15" /><path d="M4 5c-5 8-5 16 0 24M60 5c5 8 5 16 0 24" /></g>
      </>
    ),
  },
  {
    id: 'conductor', label: 'Conductor', about: 'a steady beat', tile: 'var(--sky)',
    picture: (
      <>
        <g className="beats"><path d="M30 38 54 5" stroke={INK} strokeWidth="4" strokeLinecap="round" /><circle cx="27" cy="42" r="6" fill="#ff7a66" /></g>
        <path d="M13 55c-3-12 5-20 15-20 9 0 14 4 14 9 0 7-6 9-12 9z" fill="#ffffff" /><rect x="3" y="44" width="17" height="13" rx="4" fill={INK} />
      </>
    ),
  },
  {
    id: 'pieces', label: 'Pieces', about: 'your scores and pages', tile: 'var(--lilac)',
    picture: (
      <>
        <rect x="8" y="8" width="34" height="46" rx="6" fill={INK} />
        <g className="lifts"><rect x="20" y="4" width="36" height="48" rx="6" fill="#ffffff" /><path d="M27 15h22M27 21h22M27 35h22M27 41h22" stroke="#b9c3dc" strokeWidth="2.5" strokeLinecap="round" /><circle cx="33" cy="21" r="4" fill="#ff7a66" /><circle cx="44" cy="16" r="4" fill={INK} /><circle cx="40" cy="38" r="4" fill={INK} /></g>
      </>
    ),
  },
  {
    id: 'play', label: 'Play', about: 'a band, bells and a piano', tile: 'var(--peach)',
    picture: (
      <>
        <rect x="2" y="8" width="60" height="46" rx="9" fill={INK} />
        {[7, 24, 41].map((x) => <rect key={x} x={x} y="13" width="15.5" height="36" rx="4" fill="#ffffff" />)}
        <rect className="key-a" x="7" y="13" width="15.5" height="36" rx="4" fill="#ff8f8a" /><rect className="key-b" x="24" y="13" width="15.5" height="36" rx="4" fill="#ffe066" /><rect className="key-c" x="41" y="13" width="15.5" height="36" rx="4" fill="#5fd6c6" />
        <rect x="18" y="13" width="10" height="20" rx="3" fill={INK} /><rect x="35" y="13" width="10" height="20" rx="3" fill={INK} />
      </>
    ),
  },
];

export function MusicStage({ room, onChoose }: { room: string; onChoose: (id: string) => void }) {
  const now = THINGS.find((t) => t.id === room) ?? THINGS[0];
  const nav = useRef<HTMLElement | null>(null);
  useEffect(() => { dealIn(nav.current); }, []);
  const router = useRouter();
  // Which way this phone would not turn for us, so the person has to.
  const [byHand, setByHand] = useState<Way | null>(null);
  // On a phone the room is held sideways, like the instruments in it. The
  // installed app can turn by itself as the room opens; a browser turns only
  // when somebody presses the button. Whichever way it is held, and however it
  // came to be, the button for the other way is there (app/globals.css shows the
  // right one). Leaving lets the phone turn as it likes.
  useEffect(() => {
    let gone = false;
    if (isInstalledPhone() && !keptUpright()) void turnTo('landscape', false).then(() => { if (gone) turnBack(); });
    return () => { gone = true; turnBack(); };
  }, []);
  // Once the phone has been turned, what to do is done.
  useEffect(() => {
    const held = window.matchMedia('(orientation: portrait)');
    const done = () => setByHand(null);
    held.addEventListener('change', done);
    return () => held.removeEventListener('change', done);
  }, []);
  const turn = async (way: Way) => {
    keepUpright(way === 'portrait');
    setByHand((await turnTo(way)) ? null : way);
  };
  const { tutorial } = useTutorialMode();
  const leave = () => { if (window.history.length > 1) router.back(); else router.push('/'); };
  return (
    <nav ref={nav} className="music-stage" aria-label="The Music room">
      <div className="music-bar" data-music-bar>
        <button type="button" onClick={leave} data-music-leave>‹ Leave{tutorial && <small className="music-sample">Tutorial</small>}</button>
        <button type="button" className="music-turn" onClick={() => void turn('landscape')} data-music-turn>
          <svg viewBox="0 0 32 32" aria-hidden><rect x="4" y="11" width="24" height="13" rx="3" fill="currentColor" /><path d="M9 7a10 10 0 0 1 14 0m0-4v4h-4" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
          Turn sideways
        </button>
        <button type="button" className="music-upright" onClick={() => void turn('portrait')} aria-label="Turn upright" title="Turn upright" data-music-upright>
          <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden><rect x="4.5" y="8" width="13" height="20" rx="3" /><path d="M9.5 24h3M28 21A13.5 13.5 0 0 0 21 7.5m4.6-2.3L21 7.4l1.9 4.9" /></svg>
        </button>
      </div>
      {byHand && (
        <p className="music-turn-say" data-way={byHand} role="status">
          {byHand === 'landscape'
            ? <>Turn your phone on its side. If the room stays upright, switch off your phone&rsquo;s rotation lock.</>
            : <>Turn your phone upright. If the room stays sideways, switch off your phone&rsquo;s rotation lock.</>}
        </p>
      )}
      <div className="music-things">
        {THINGS.map((t) => (
          <button key={t.id} type="button" className="music-thing" style={{ ['--tile' as string]: t.tile }} aria-current={t.id === now.id ? 'page' : undefined} aria-label={`${t.label}: ${t.about}`} onClick={(e) => { hop(e.currentTarget.querySelector('svg')); onChoose(t.id); }} data-room={t.id} data-quest={`room-${t.id}`}>
            <svg viewBox="0 0 64 58" aria-hidden>{t.picture}</svg>
            <span>{t.label}</span>
          </button>
        ))}
      </div>
    </nav>
  );
}
