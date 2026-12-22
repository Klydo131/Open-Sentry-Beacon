'use client';

// The sound of a key pressed on the screen's piano: starts under the finger,
// dies when it lifts. One audio clock, opened by the first press (a phone lets
// sound start only inside a tap) and closed when the screen is left.

import { useCallback, useEffect, useMemo, useRef } from 'react';
import { closeAudio, note, openAudio, sustain, type Timbre } from '@/lib/music/audio';
import { midiToHz } from '@/lib/music/notes';

export function useKeySound(timbre: Timbre = 'piano') {
  const clock = useRef<AudioContext | null>(null);
  const ringing = useRef(new Map<number, () => void>());
  const sound = useRef(timbre);
  sound.current = timbre;

  const open = useCallback(() => {
    if (!clock.current || clock.current.state === 'closed') clock.current = openAudio();
    if (clock.current?.state === 'suspended') void clock.current.resume().catch(() => {});
    return clock.current;
  }, []);
  const down = useCallback((midi: number) => {
    const ctx = open();
    if (!ctx) return;
    ringing.current.get(midi)?.();
    ringing.current.set(midi, sustain(ctx, ctx.destination, midiToHz(midi), 0.9, sound.current));
  }, [open]);
  const up = useCallback((midi: number) => {
    ringing.current.get(midi)?.();
    ringing.current.delete(midi);
  }, []);
  /** One note of a set length, now. */
  const strike = useCallback((midi: number, seconds: number) => {
    const ctx = open();
    if (ctx) note(ctx, ctx.destination, midiToHz(midi), ctx.currentTime + 0.02, seconds, 0.9, sound.current);
  }, [open]);

  useEffect(() => {
    const quiet = () => { ringing.current.forEach((off) => off()); ringing.current.clear(); };
    const hidden = () => { if (document.hidden) quiet(); };
    document.addEventListener('visibilitychange', hidden);
    return () => {
      document.removeEventListener('visibilitychange', hidden);
      quiet();
      closeAudio(clock.current);
      clock.current = null;
    };
  }, []);
  return useMemo(() => ({ down, up, strike }), [down, up, strike]);
}
