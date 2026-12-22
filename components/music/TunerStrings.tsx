// The Tuner's stripes and its strings.
//
// THE STRIPES run to the left while the note is low and to the right while it
// is high, slower the nearer it is, and stand still when it is right: what a
// strobe tuner has shown since the 1930s, because an eye sees a crawl long
// before it sees a needle move by a hair.
//
// THE STRINGS are the instrument's own. Play one and the tuner finds which it
// is; tap one to hear its note and tune only that. A tuned string is ticked.

import { useEffect, useRef } from 'react';
import { prefersLessMotion } from '@/lib/motion';
import { NOTE_COLOUR, midiName } from '@/lib/music/notes';
import type { Stringed } from '@/lib/music/strings';

/** One dark stripe and one light one, in pixels. */
const STRIPE = 36;

export function Stripes({ cents, inTune }: { cents: number | null; inTune: boolean }) {
  const strip = useRef<HTMLDivElement>(null);
  const off = useRef(0);
  off.current = cents ?? 0;
  const running = cents !== null;
  useEffect(() => {
    if (!running || prefersLessMotion()) return undefined;
    let frame = 0;
    let at = 0;
    let before = performance.now();
    const run = (now: number) => {
      // A cent is three pixels a second; past half a semitone it only blurs.
      const c = Math.max(-50, Math.min(50, off.current));
      at = (at + (c * 3 * Math.min(100, now - before)) / 1000) % STRIPE;
      before = now;
      if (strip.current) strip.current.style.transform = `translateX(${at.toFixed(1)}px)`;
      frame = requestAnimationFrame(run);
    };
    frame = requestAnimationFrame(run);
    return () => cancelAnimationFrame(frame);
  }, [running]);
  return (
    <div className="stripes" data-on={running ? '' : undefined} data-still={inTune ? '' : undefined} aria-hidden data-tuner-stripes>
      <div ref={strip} />
    </div>
  );
}

export function Strings({ of, sounding, chosen, done, onChoose }: {
  of: Stringed;
  /** Which string is heard now. */
  sounding: number | null;
  chosen: number | null;
  done: ReadonlySet<number>;
  onChoose: (index: number) => void;
}) {
  return (
    <div className="strings" role="group" aria-label={`${of.name} strings`} data-tuner-strings>
      {of.strings.map((midi, i) => (
        <button
          key={i}
          type="button"
          className="string"
          aria-pressed={chosen === i}
          aria-label={`${midiName(midi)} string${done.has(i) ? ', tuned' : ''}`}
          data-sounding={sounding === i ? '' : undefined}
          data-done={done.has(i) ? '' : undefined}
          style={{ ['--note' as string]: NOTE_COLOUR[midi % 12], ['--gauge' as string]: `${1.5 + ((76 - midi) / 48) * 5}px` }}
          onClick={() => onChoose(i)}
        >
          <span>{midiName(midi).replace(/\d+$/, '')}</span>
          <i aria-hidden />
        </button>
      ))}
    </div>
  );
}

/** One octave of a piano, the note heard lit in its own colour: where it is, for whoever does not know its name. */
export function OctaveLamp({ midi }: { midi: number | null }) {
  const on = midi === null ? -1 : ((midi % 12) + 12) % 12;
  const key = (pitch: number, x: number, black: boolean) => (
    <rect
      key={pitch}
      x={x}
      y="0"
      width={black ? 18 : 28}
      height={black ? 58 : 94}
      rx={black ? 4 : 6}
      fill={on === pitch ? NOTE_COLOUR[pitch] : black ? '#17213c' : '#ffffff'}
      stroke="#17213c"
      strokeWidth="2"
      data-lit={on === pitch ? '' : undefined}
    />
  );
  return (
    <svg viewBox="-1 -1 212 96" className="octave-lamp" aria-hidden data-tuner-octave>
      {[0, 2, 4, 5, 7, 9, 11].map((p, i) => key(p, i * 30 + 1, false))}
      {([[1, 0], [3, 1], [6, 3], [8, 4], [10, 5]] as const).map(([p, i]) => key(p, i * 30 + 21, true))}
    </svg>
  );
}
