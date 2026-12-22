'use client';

// The candles either side of the piece's name. Playing well lights them, and in a piece with several voices
// each flame brings another voice in to sing with you. None is ever blown out.

export function Candles({ lit, from, to }: { lit: number; from: number; to: number }) {
  return (
    <span className="flex shrink-0 items-end gap-2 px-2 sm:gap-4 sm:px-5" aria-hidden>
      {Array.from({ length: to - from }, (_, i) => (
        <span key={i} className="candle" data-lit={from + i < lit ? '' : undefined}><i /><b /></span>
      ))}
    </span>
  );
}
