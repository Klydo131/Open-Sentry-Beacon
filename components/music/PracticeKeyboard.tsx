'use client';

// The piano under the sheet: as many keys as the piece needs, the ones to
// press lit from the front, a wrong one crossed for a moment. A key goes down
// when it is pressed, as ivory does. Several fingers play several notes.
// It scrolls itself to the notes that come next, because a finger on it is
// playing and cannot also be scrolling.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeftGlyph } from '@/components/Glyph';
import { keyLetter, noteKey, playable } from '@/lib/music/computer-keys';
import { NOTE_COLOUR, midiName } from '@/lib/music/notes';
import { isBlack } from '@/lib/music/practice';
import { noteRises } from '@/lib/music/sparks';

/** A white key is never narrower than this: a fingertip. */
const KEY_MIN = 38;
/** While the piece plays by itself nobody presses: the whole piano fits, however narrow. */
const KEY_SEEN = 8;
/** Below this a key's name does not fit on it. */
const KEY_NAMED = 30;
/** Between this and that, its letter alone, small. */
const KEY_LETTER = 15;

export function PracticeKeyboard({ low, high, lit, near, onDown, onUp, sounding, names = true, className = '' }: {
  low: number;
  high: number;
  /** The keys to press now. */
  lit: readonly number[];
  /** The notes coming next, kept in view without being lit. */
  near?: readonly number[];
  /** Returns false for a wrong key, which is shown red. */
  onDown: (midi: number) => boolean;
  onUp: (midi: number) => void;
  /** The piece is playing by itself, and these are the notes sounding: they go down as if played. */
  sounding?: readonly number[];
  /** Write each key's name on it. */
  names?: boolean;
  className?: string;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(360);
  const [down, setDown] = useState<readonly { finger: number; midi: number; good: boolean }[]>([]);
  const held = useRef(new Map<number, number>());

  useEffect(() => {
    const el = box.current;
    if (!el) return undefined;
    const watch = new ResizeObserver(() => setWidth(el.clientWidth));
    watch.observe(el);
    return () => watch.disconnect();
  }, []);

  const keys = useMemo(() => Array.from({ length: high - low + 1 }, (_, i) => low + i), [low, high]);
  const whites = useMemo(() => keys.filter((k) => !isBlack(k)), [keys]);
  const wide = Math.max(sounding ? KEY_SEEN : KEY_MIN, width / whites.length);
  const leftOf = useCallback((midi: number) => whites.filter((w) => w < midi).length * wide, [whites, wide]);

  // The computer's letters play the octave the next note is in.
  const next = lit.length ? lit : near ?? [];
  const wanted = next.length ? Math.min(...next) : null;
  const highest = next.length ? Math.max(...next) : null;
  const [base, setBase] = useState(() => Math.max(low, Math.min(60, high - 11)));
  useEffect(() => { if (wanted !== null && (wanted < base || wanted > base + 16)) setBase(Math.floor(wanted / 12) * 12); }, [wanted, base]);

  useEffect(() => {
    const el = box.current;
    if (!el || wanted === null || highest === null) return;
    const left = leftOf(wanted);
    const right = leftOf(highest) + wide;
    if (left < el.scrollLeft || right > el.scrollLeft + el.clientWidth) el.scrollLeft = Math.max(0, (left + right) / 2 - el.clientWidth / 2);
  }, [wanted, highest, leftOf, wide]);

  const press = (finger: number, midi: number) => {
    const before = held.current.get(finger);
    if (before === midi) return;
    if (before !== undefined) lift(finger);
    held.current.set(finger, midi);
    const good = onDown(midi);
    // A right key throws a note into the air. A wrong one throws nothing.
    const el = good ? box.current?.querySelector(`[data-pkey="${midi}"]`) : null;
    if (el) noteRises(box.current!.parentElement, el, NOTE_COLOUR[midi % 12]);
    setDown((d) => [...d.filter((x) => x.finger !== finger), { finger, midi, good }]);
  };
  const lift = (finger: number) => {
    const midi = held.current.get(finger);
    if (midi === undefined) return;
    held.current.delete(finger);
    onUp(midi);
    setDown((d) => d.filter((x) => x.finger !== finger));
  };
  const now = useRef({ press, lift, base, onUp });
  now.current = { press, lift, base, onUp };
  useEffect(() => {
    // Finger numbers of their own for the computer's keys, clear of real ones.
    const finger = (code: string) => -1000 - (noteKey(code) ?? 0);
    const keydown = (e: KeyboardEvent) => {
      const step = noteKey(e.code);
      if (step === null || !playable(e)) return;
      e.preventDefault();
      now.current.press(finger(e.code), now.current.base + step);
    };
    const keyup = (e: KeyboardEvent) => { if (noteKey(e.code) !== null) now.current.lift(finger(e.code)); };
    const letGo = () => { [...held.current.keys()].forEach((f) => now.current.lift(f)); };
    window.addEventListener('keydown', keydown);
    window.addEventListener('keyup', keyup);
    window.addEventListener('blur', letGo);
    return () => {
      window.removeEventListener('keydown', keydown);
      window.removeEventListener('keyup', keyup);
      window.removeEventListener('blur', letGo);
      held.current.forEach((midi) => now.current.onUp(midi));
      held.current.clear();
    };
  }, []);

  const scrolls = wide * whites.length > width + 2;
  const nudge = (by: number) => { if (box.current) box.current.scrollLeft += by * wide * 7; };
  const key = (midi: number) => {
    const black = isBlack(midi);
    const pressed = down.find((d) => d.midi === midi) ?? (sounding?.includes(midi) ? { good: true } : undefined);
    const want = lit.includes(midi);
    const letter = keyLetter(midi - base);
    return (
      <button
        key={midi}
        type="button"
        aria-label={`${midiName(midi)}${want ? ', play this' : ''}`}
        aria-pressed={!!pressed}
        data-pkey={midi}
        data-want={want ? '' : undefined}
        data-press={pressed ? (pressed.good ? 'good' : 'wrong') : undefined}
        onPointerDown={(e) => {
          e.preventDefault();
          try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* not every browser */ }
          press(e.pointerId, midi);
        }}
        onPointerUp={(e) => lift(e.pointerId)}
        onPointerCancel={(e) => lift(e.pointerId)}
        onLostPointerCapture={(e) => lift(e.pointerId)}
        onKeyDown={(e) => {
          if ((e.key !== 'Enter' && e.key !== ' ') || e.repeat) return;
          e.preventDefault();
          press(-1, midi);
          window.setTimeout(() => now.current.lift(-1), 250);
        }}
        onContextMenu={(e) => e.preventDefault()}
        className={`pkey absolute top-0 flex select-none flex-col items-center justify-end text-[0.75rem] font-bold ${black ? 'pkey-black z-10 h-[62%]' : 'pkey-white'}`}
        style={{
          left: black ? leftOf(midi) - wide * 0.31 : leftOf(midi),
          width: black ? wide * 0.62 : wide,
          ['--note' as string]: NOTE_COLOUR[midi % 12],
        }}
      >
        <span className="key-hint" aria-hidden>{letter}</span>
        {want && !pressed && <span aria-hidden className="pkey-dot mb-1" />}
        {pressed && !pressed.good && <span aria-hidden className="text-lg leading-none">✕</span>}
        {names && !black && wide >= KEY_NAMED && <span className="pkey-name" aria-hidden>{midi % 12 === 0 ? midiName(midi) : midiName(midi).replace(/\d+$/, '')}</span>}
        {names && !black && wide < KEY_NAMED && wide >= KEY_LETTER && <span className="pkey-letter" aria-hidden>{midiName(midi).replace(/\d+$/, '')}</span>}
      </button>
    );
  };

  return (
    <div className={`relative ${className}`} data-practice-keys data-watched={sounding ? '' : undefined}>
      <div ref={box} className="h-full touch-none overflow-hidden" role="group" aria-label={`Piano, ${midiName(low)} to ${midiName(high)}`}>
        <div className="relative h-full" style={{ width: wide * whites.length }}>{keys.map(key)}</div>
      </div>
      {scrolls && ([-1, 1] as const).map((by) => (
        <button
          key={by}
          type="button"
          onClick={() => nudge(by)}
          aria-label={by < 0 ? 'Lower keys' : 'Higher keys'}
          className={`music-round tap-sm absolute top-1 z-20 grid w-11 place-items-center ${by < 0 ? 'left-1' : 'right-1 rotate-180'}`}
        >
          <ChevronLeftGlyph size={20} />
        </button>
      ))}
    </div>
  );
}
