'use client';

// The metronome that stands by the music. It is the speed control: slide the
// weight on its rod, as on a clockwork one, up for slower and down for faster. It
// swings in time while the music plays. The arrow keys, − and + do the same.

import { useImperativeHandle, useRef, type Ref } from 'react';

export interface MetronomeHandle {
  /** Swing to where this many beats have got to, or hang still with null. */
  swing: (beats: number | null) => void;
}

const LOW = 40;
const HIGH = 120;
/** Where the weight sits on the rod, in the drawing's own units. */
const TOP = 42;
const BOTTOM = 112;
const PIVOT = 150;
const REACH = 22;

const WORDS: [number, string][] = [[60, 'Largo, very slow'], [76, 'Adagio, slow'], [108, 'Andante, walking'], [120, 'Moderato'], [168, 'Allegro, lively'], [Infinity, 'Presto, fast']];
export const tempoWord = (bpm: number) => WORDS.find(([to]) => bpm < to)![1];

export function Metronome({ percent, onPercent, bpm, handle, className = '' }: {
  percent: number;
  /** Left out where it only swings. */
  onPercent?: (percent: number) => void;
  bpm: number;
  handle?: Ref<MetronomeHandle>;
  className?: string;
}) {
  const rod = useRef<SVGGElement>(null);
  const box = useRef<SVGSVGElement>(null);
  useImperativeHandle(handle, () => ({
    swing: (beats) => {
      if (!rod.current) return;
      const still = beats === null || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      rod.current.setAttribute('transform', `rotate(${still ? 0 : (REACH * Math.cos(Math.PI * beats)).toFixed(2)} 60 ${PIVOT})`);
    },
  }), []);

  const set = (n: number) => onPercent?.(Math.max(LOW, Math.min(HIGH, Math.round(n / 5) * 5)));
  const drag = (e: React.PointerEvent) => {
    const r = box.current?.getBoundingClientRect();
    if (!r) return;
    const y = ((e.clientY - r.top) / r.height) * 180;
    set(LOW + ((y - TOP) / (BOTTOM - TOP)) * (HIGH - LOW));
  };
  const y = TOP + ((percent - LOW) / (HIGH - LOW)) * (BOTTOM - TOP);

  return (
    <div className={`metronome ${className}`} data-metronome>
      <svg
        ref={box}
        viewBox="0 0 120 180"
        className={onPercent ? 'metronome-box cursor-ns-resize touch-none' : 'metronome-box'}
        {...(onPercent ? {
          role: 'slider',
          tabIndex: 0,
          'aria-label': 'Speed: slide the weight',
          'aria-valuemin': LOW,
          'aria-valuemax': HIGH,
          'aria-valuenow': percent,
          'aria-valuetext': `${bpm} beats a minute, ${tempoWord(bpm)}`,
          onPointerDown: (e: React.PointerEvent) => { try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* not every browser */ } drag(e); },
          onPointerMove: (e: React.PointerEvent) => { if (e.buttons) drag(e); },
          onKeyDown: (e: React.KeyboardEvent) => {
            const by = { ArrowUp: 5, ArrowRight: 5, ArrowDown: -5, ArrowLeft: -5 }[e.key];
            if (by) { e.preventDefault(); set(percent + by); }
          },
        } : { 'aria-hidden': true })}
      >
        <path d="M44 8h32l30 164H14z" fill="var(--mint)" stroke="var(--mint)" strokeWidth="8" strokeLinejoin="round" />
        <path d="M49 20h22l20 118H29z" fill="var(--deep)" />
        <path d="M54 26h12v108H54z" fill="var(--ink-2)" />
        {Array.from({ length: 13 }, (_, i) => <path key={i} d={`M${i % 3 ? 57 : 55} ${34 + i * 8}h${i % 3 ? 6 : 10}`} stroke="#8fa0cc" strokeWidth="1.2" />)}
        <g ref={rod}>
          <path d={`M60 ${PIVOT}V16`} stroke="#ffffff" strokeWidth="2.6" strokeLinecap="round" />
          <path d={`M49 ${y - 7}h22l-4 15H53z`} fill="var(--lemon)" stroke="var(--lemon)" strokeWidth="3" strokeLinejoin="round" data-metronome-weight />
        </g>
        <path d="M27 138h66l6 34H21z" fill="var(--mint)" stroke="var(--mint)" strokeWidth="6" strokeLinejoin="round" />
        <circle cx="60" cy="156" r="5" fill="var(--deep)" />
      </svg>
      {onPercent && (
        <div className="mt-1 text-center">
          <p className="text-sm font-bold tabular-nums"><span aria-hidden>♩ = </span>{bpm}<span className="sr-only"> beats a minute</span></p>
          <p className="text-xs">{tempoWord(bpm)}</p>
          <div className="mt-1 flex items-center justify-center gap-1" role="group" aria-label="Speed">
            <button type="button" className="music-round tap-sm w-11" onClick={() => set(percent - 10)} disabled={percent <= LOW} aria-label="Slower">−</button>
            <span className="w-12 text-sm font-bold tabular-nums" data-practice-speed>{percent}%</span>
            <button type="button" className="music-round tap-sm w-11" onClick={() => set(percent + 10)} disabled={percent >= HIGH} aria-label="Faster">+</button>
          </div>
        </div>
      )}
    </div>
  );
}
