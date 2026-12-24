'use client';

// A recording of a passage, played in a page: which verse is being read, its
// pace, and a way to begin anywhere. The Study Room's guided study and ten
// minutes at home both listen through this.
//
// FETCHED ONLY WHEN PLAY IS PRESSED, and kept on the device once heard.

import { useEffect, useRef, useState } from 'react';
import { usePlayer } from '@/lib/player';
import { readingKept, readingOf, verseAt, type Reading } from '@/lib/study/guided';

const SLOW = 'beacon-reading-slow';
export const clockOf = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

/** `quiet` pauses it: the words are put away for now. */
export function useReading(reading: Reading, quiet = false) {
  const [state, setState] = useState<'still' | 'fetching' | 'playing'>('still');
  const [now, setNow] = useState(0);
  const [long, setLong] = useState(0);
  const [slow, setSlow] = useState(false);
  const [kept, setKept] = useState(true);
  const [trouble, setTrouble] = useState('');
  const sound = useRef<HTMLAudioElement | null>(null);
  const address = useRef('');
  const gone = useRef(false);
  const lit = useRef<HTMLButtonElement | null>(null);
  const player = usePlayer();

  useEffect(() => {
    gone.current = false;
    try { setSlow(localStorage.getItem(SLOW) === '1'); } catch { /* the usual pace */ }
    readingKept(reading).then((k) => { if (!gone.current) setKept(k); }, () => setKept(false));
    return () => {
      gone.current = true;
      sound.current?.pause();
      sound.current = null;
      if (address.current) URL.revokeObjectURL(address.current);
      address.current = '';
    };
  }, [reading]);

  useEffect(() => { if (quiet) sound.current?.pause(); }, [quiet]);

  const speaking = state === 'playing' || now > 0 ? verseAt(reading, now) : 0;
  useEffect(() => {
    if (state !== 'playing' || !lit.current) return;
    const spot = lit.current.getBoundingClientRect();
    if (spot.top > 120 && spot.bottom < window.innerHeight - 160) return;
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    lit.current.scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' });
  }, [speaking, state]);

  const play = async (from?: number) => {
    setTrouble('');
    if (player?.playing) player.toggle();
    try {
      if (!sound.current) {
        setState('fetching');
        const blob = await readingOf(reading);
        if (gone.current) return;
        setKept(true);
        address.current = URL.createObjectURL(blob);
        const el = new Audio(address.current);
        el.ontimeupdate = () => setNow(el.currentTime);
        el.onloadedmetadata = () => setLong(el.duration);
        el.onplay = () => setState('playing');
        el.onpause = () => setState('still');
        el.onended = () => { el.currentTime = 0; setNow(0); };
        sound.current = el;
      }
      const el = sound.current;
      el.playbackRate = slow ? 0.85 : 1;
      if (from !== undefined) { el.currentTime = from; setNow(from); }
      await el.play();
    } catch (cause) {
      if (gone.current) return;
      setState('still');
      // Some browsers want the press again once the sound has arrived.
      setTrouble(cause instanceof DOMException && cause.name === 'NotAllowedError' ? 'It is ready. Press Play once more.'
        : 'The reading needs a connection the first time. You can still read it below.');
    }
  };
  const pace = () => {
    setSlow(!slow);
    if (sound.current) sound.current.playbackRate = slow ? 1 : 0.85;
    try { localStorage.setItem(SLOW, slow ? '0' : '1'); } catch { /* this visit only */ }
  };

  const pause = () => sound.current?.pause();
  return { state, now, long, slow, kept, trouble, speaking, lit, play, pause, pace };
}
