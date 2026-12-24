'use client';

// One verse of a hymn to begin with, and its tune for a home that does not
// know it. The words, tune and setting are all in the public domain
// (lib/music/hymns.ts). Fetched only when somebody begins.

import { useEffect, useRef, useState } from 'react';
import { PauseGlyph, PlayGlyph } from '@/components/Glyph';
import { usePlayer } from '@/lib/player';
import { hymnFor, sungWords } from '@/lib/home-worship';
import { closeAudio, note, openAudio, schedule } from '@/lib/music/audio';
import { HYMNS } from '@/lib/music/hymns';
import { midiToHz } from '@/lib/music/notes';
import { parseVoice, type Tune } from '@/lib/music/tunes';

const STEP: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

/** Every note of every voice: when, how long, in seconds, and how high. */
function notesOf(tune: Tune): { at: number; seconds: number; midi: number }[] {
  const beat = 60 / tune.tempo;
  const out: { at: number; seconds: number; midi: number }[] = [];
  for (const voice of [...(tune.right ?? []), ...(tune.left ?? [])]) {
    let at = 0;
    const held = new Map<number, (typeof out)[number]>();
    for (const tone of parseVoice(voice).flat()) {
      const seconds = tone.length * beat;
      const tied = new Map<number, (typeof out)[number]>();
      for (const p of tone.pitches) {
        const midi = 12 * (p.octave + 1) + STEP[p.step] + p.alter;
        const before = held.get(midi);
        const n = before ?? { at, seconds: 0, midi };
        n.seconds += seconds;
        if (!before) out.push(n);
        if (tone.tied) tied.set(midi, n);
      }
      held.clear();
      tied.forEach((n, midi) => held.set(midi, n));
      at += seconds;
    }
  }
  return out.sort((a, b) => a.at - b.at);
}

export function Hymn({ index }: { index: number }) {
  const [tune] = useState(() => hymnFor(HYMNS, index, new Date()));
  const [playing, setPlaying] = useState(false);
  const stop = useRef<(() => void) | null>(null);
  const player = usePlayer();

  useEffect(() => {
    // Put away, or another screen: the tune does not play on by itself.
    const hidden = () => { if (document.hidden) stop.current?.(); };
    document.addEventListener('visibilitychange', hidden);
    return () => { document.removeEventListener('visibilitychange', hidden); stop.current?.(); };
  }, []);

  const play = () => {
    if (player?.playing) player.toggle();
    const ctx = openAudio();
    if (!ctx) return;
    if (ctx.state === 'suspended') void ctx.resume().catch(() => {});
    const notes = notesOf(tune);
    const from = ctx.currentTime + 0.2;
    const end = Math.max(...notes.map((n) => n.at + n.seconds));
    let next = 0;
    const quit = schedule(ctx, (until) => {
      while (next < notes.length && from + notes[next].at < until) {
        const n = notes[next];
        note(ctx, ctx.destination, midiToHz(n.midi), from + n.at, n.seconds * 0.95, 0.35, 'organ');
        next += 1;
      }
      if (ctx.currentTime > from + end + 0.6) stop.current?.();
    });
    stop.current = () => { stop.current = null; quit(); closeAudio(ctx); setPlaying(false); };
    setPlaying(true);
  };

  return (
    <div data-together-hymn={tune.id}>
      <p className="text-xl font-bold text-navy sm:text-2xl">{tune.title}</p>
      <p lang="en" className="mt-3 text-xl leading-relaxed text-navy sm:text-2xl sm:leading-relaxed">{sungWords(tune.words ?? '')}</p>
      <button type="button" data-together-tune onClick={() => (playing ? stop.current?.() : play())}
        className="tap mt-5 inline-flex items-center gap-2 rounded-xl bg-white px-5 text-lg font-semibold text-navy ring-1 ring-navy/20">
        {playing ? <PauseGlyph size={22} /> : <PlayGlyph size={22} />}{playing ? 'Stop the tune' : 'Hear the tune'}
      </button>
      <p className="mt-5 text-base text-gray-600">Or sing one you all know. No voice is too small.</p>
    </div>
  );
}
