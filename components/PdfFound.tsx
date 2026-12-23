'use client';

// The word somebody looked for, marked on the picture of a page. The letters'
// places come from the PDF itself.

import { useEffect, useState } from 'react';
import { piecesOf, plain, type WordsPage } from '@/lib/pdf-words';

interface Shaped extends WordsPage { getViewport(o: { scale: number }): { width: number; height: number; convertToViewportPoint?(x: number, y: number): number[] } }

/** `shape` is the box's own height over its width: a page of another shape lies in the middle of it. */
export function PdfFound({ doc, page, look, shape }: { doc: { getPage(n: number): Promise<unknown> }; page: number; look: string; shape: number }) {
  const [at, setAt] = useState<Array<[number, number, number, number]>>([]);
  useEffect(() => {
    let live = true;
    setAt([]);
    const want = plain(look.replace(/\s+/g, ' ').trim());
    if (want.length < 2) return undefined;
    void doc.getPage(page).then(async (raw) => {
      const p = raw as Shaped;
      const v = p.getViewport({ scale: 1 });
      const spots: Array<[number, number, number, number]> = [];
      const fit = Math.min(1 / v.width, shape / v.height);
      const [ox, oy] = [(1 - v.width * fit) / 2, (shape - v.height * fit) / 2];
      for (const piece of await piecesOf(p)) {
        const low = plain(piece.str);
        for (let i = low.indexOf(want); i >= 0 && spots.length < 60; i = low.indexOf(want, i + want.length)) {
          const size = Math.hypot(piece.transform[2], piece.transform[3]) || piece.height;
          const each = piece.width / Math.max(1, piece.str.length);
          const [x0, y0] = v.convertToViewportPoint?.(piece.transform[4] + each * i, piece.transform[5] - size * 0.22) ?? [0, 0];
          const [x1, y1] = v.convertToViewportPoint?.(piece.transform[4] + each * (i + want.length), piece.transform[5] + size * 0.85) ?? [0, 0];
          spots.push([ox + Math.min(x0, x1) * fit, (oy + Math.min(y0, y1) * fit) / shape, Math.abs(x1 - x0) * fit, (Math.abs(y1 - y0) * fit) / shape]);
        }
      }
      if (live) setAt(spots);
    }).catch(() => undefined);
    return () => { live = false; };
  }, [doc, page, look, shape]);
  return <>{at.map(([x, y, w, h], i) => <span key={i} aria-hidden className="pdf-found-spot" style={{ left: `${x * 100}%`, top: `${y * 100}%`, width: `${w * 100}%`, height: `${h * 100}%` }} />)}</>;
}
