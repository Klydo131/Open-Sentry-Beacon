'use client';

// Reading the notes on the pages of a PDF that is only pictures: a scan, or
// photos put together by lib/music/page-pdf.ts. Each page is drawn by pdf.js
// and read by lib/music/page-read.ts on a thread of its own, two at a time
// where the phone has room, so the screen never stops. Nothing leaves the
// phone. What was read is kept beside the piece (lib/music/pieces.ts), so a
// piece is read once.

import { asChoir } from '@/lib/music/choir';
import { PDF_LIMITS, type PageInk } from '@/lib/music/pdf-ink';
import { PdfScoreError, readPdfScore, type PdfPlaces } from '@/lib/music/pdf-score';
import type { Score } from '@/lib/music/musicxml';
import type { PageAnswer, PageAsk } from '@/lib/music/page-worker';
import type { PageReading } from '@/lib/music/page-read';
import { loadPdfJs, openPdf } from '@/lib/pdfjs';

/** One page as it is kept: its ink, and where its staves really run, for a page that is not quite straight. */
export interface PictureInk { ink: PageInk; staves: { y: number; x: number; step: number; mid: number[] }[]; sure: number }

/** The long side of a page as it is read, in pixels: about 220 to the inch on A4. */
const LONG = 2600;
/** A page read takes seconds, so a very long book is not begun. */
export const PICTURE_PAGES = 40;
/** Under this, the reader was guessing. */
const LEAST_SURE = 0.6;
/** A page that takes longer than this to draw is broken, or made to be. */
const DRAW_MS = 60_000;

interface Doc { numPages: number; getPage(n: number): Promise<Page> }
interface Page {
  getViewport(o: { scale: number }): { width: number; height: number };
  render(o: { canvasContext: CanvasRenderingContext2D; viewport: unknown }): { promise: Promise<void> };
  cleanup(): void;
}

async function greyOf(doc: Doc, n: number): Promise<PageAsk> {
  const page = await doc.getPage(n);
  const base = page.getViewport({ scale: 1 });
  const viewport = page.getViewport({ scale: LONG / Math.max(1, base.width, base.height) });
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(viewport.width));
  canvas.height = Math.max(1, Math.round(viewport.height));
  const g = canvas.getContext('2d', { willReadFrequently: true });
  if (!g) throw new PdfScoreError('This phone could not draw the page.');
  g.fillStyle = '#fff';
  g.fillRect(0, 0, canvas.width, canvas.height);
  await page.render({ canvasContext: g, viewport }).promise;
  const { width, height } = canvas;
  const rgba = g.getImageData(0, 0, width, height).data;
  const grey = new Uint8Array(width * height);
  for (let i = 0, j = 0; i < grey.length; i++, j += 4) grey[i] = (rgba[j] * 77 + rgba[j + 1] * 150 + rgba[j + 2] * 29) >> 8;
  canvas.width = 0;
  page.cleanup();
  return { width, height, grey };
}

const kept = (r: PageReading): PictureInk => ({
  ink: r.ink,
  sure: r.sure,
  staves: r.staves.map((s) => {
    const at = (s.x0 + s.x1) / 2 / s.step;
    const scale = r.ink.width > 0 ? r.scale : 1;
    // Every fourth place is plenty for a page's gentle bend.
    const mid: number[] = [];
    for (let i = 0; i < s.mid.length; i += 4) mid.push(s.mid[i] / scale);
    return { y: s.mid[Math.min(s.mid.length - 1, Math.round(at))] / scale, x: s.step / 2 / scale, step: (4 * s.step) / scale, mid };
  }),
});

/** Read every page. `onProgress` is told how much is done, 0 to 1, and the page it is on. */
export async function readPictures(blob: Blob, onProgress: (done: number, page: number, pages: number) => void, signal: AbortSignal): Promise<PictureInk[]> {
  const stopped = () => { if (signal.aborted) throw new DOMException('Stopped', 'AbortError'); };
  // Whatever is being waited for, stopping ends the wait.
  const halted = new Promise<never>((_, reject) => {
    if (signal.aborted) reject(new DOMException('Stopped', 'AbortError'));
    signal.addEventListener('abort', () => reject(new DOMException('Stopped', 'AbortError')), { once: true });
  });
  halted.catch(() => {});
  const within = async <T,>(wait: Promise<T>): Promise<T> => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const late = new Promise<never>((_, reject) => { timer = setTimeout(() => reject(new PdfScoreError('This file took too long to draw.')), DRAW_MS); });
    try { return await Promise.race([wait, halted, late]); } finally { clearTimeout(timer); }
  };
  const pdfjs = await within(loadPdfJs());
  const data = new Uint8Array(await blob.arrayBuffer());
  stopped();
  const file = openPdf<Doc>(pdfjs, data);
  const crew: Worker[] = [];
  const stop = () => { for (const w of crew) w.terminate(); };
  try {
    const doc = await within(file.doc);
    const pages = doc.numPages;
    if (pages > PICTURE_PAGES) throw new PdfScoreError(`This scan has ${pages} pages, and the room reads the notes of up to ${PICTURE_PAGES}.`);
    const read: (PictureInk | null)[] = Array.from({ length: pages }, () => null);
    const part = new Array<number>(pages).fill(0);
    let next = 0;
    const tell = (page: number) => onProgress(part.reduce((a, b) => a + b, 0) / pages, page, pages);
    const work = async () => {
      const worker = new Worker(new URL('./page-worker.ts', import.meta.url));
      crew.push(worker);
      while (next < pages) {
        const n = next++;
        stopped();
        const ask = await within(greyOf(doc, n + 1));
        stopped();
        tell(n + 1);
        const answer = await Promise.race([halted, new Promise<PageReading | null>((resolve, reject) => {
          worker.onerror = () => reject(new PdfScoreError('This phone could not read the notes on the page.'));
          worker.onmessage = ({ data }: MessageEvent<PageAnswer>) => {
            if ('done' in data) { part[n] = data.done; tell(n + 1); }
            else if ('read' in data) resolve(data.read);
            else reject(new PdfScoreError('This phone could not read the notes on the page.'));
          };
          worker.postMessage(ask, [ask.grey.buffer]);
        })]);
        part[n] = 1;
        tell(n + 1);
        if (answer) read[n] = kept(answer);
      }
    };
    const hands = Math.min(pages, (navigator.hardwareConcurrency || 2) >= 6 ? 3 : 2);
    await Promise.all(Array.from({ length: hands }, work));
    // A title page or a page of words has no staves; it still counts as a page.
    return read.map((r) => r ?? { ink: { width: 595, height: 842, glyphs: [], words: [], strokes: [], shapes: [], curves: [] }, staves: [], sure: 1 });
  } finally {
    stop();
    file.end();
  }
}

/** What was kept is checked before it is used, like any file. */
function sound(pages: unknown): pages is PictureInk[] {
  const n = (v: unknown) => typeof v === 'number' && Number.isFinite(v);
  const all = (list: unknown, keys: string[]) => Array.isArray(list) && list.length <= PDF_LIMITS.perPage && list.every((o) => o && keys.every((k) => n((o as Record<string, unknown>)[k])));
  return Array.isArray(pages) && pages.length > 0 && pages.length <= PICTURE_PAGES && pages.every((p) => {
    const { ink, staves, sure } = (p ?? {}) as PictureInk;
    return ink && n(sure) && n(ink.width) && n(ink.height)
      && all(ink.glyphs, ['cp', 'x', 'y', 'size']) && all(ink.strokes, ['x1', 'y1', 'x2', 'y2', 'width']) && all(ink.curves, ['x1', 'y1', 'x2', 'y2', 'top', 'bottom'])
      && Array.isArray(ink.words) && !ink.words.length && Array.isArray(ink.shapes) && !ink.shapes.length
      && all(staves, ['y', 'x', 'step']) && staves.every((s) => s.step > 0 && Array.isArray(s.mid) && s.mid.length > 0 && s.mid.length < 5000 && s.mid.every(n));
  });
}

export interface PictureScore { score: Score; uneven: number; places: PdfPlaces; bars: number }

/** The notes, from what was read. Throws PdfScoreError when it was too unclear to trust. */
export function scoreOfPictures(pages: unknown, title: string): PictureScore {
  if (!sound(pages)) throw new PdfScoreError('What was kept of this piece could not be used. Read it again.');
  const staves = pages.flatMap((p) => p.staves);
  if (!staves.length) throw new PdfScoreError('No lines of music were found on these pages.');
  const withNotes = pages.filter((p) => p.staves.length);
  if (withNotes.reduce((s, p) => s + p.sure, 0) / withNotes.length < LEAST_SURE) {
    throw new PdfScoreError('The notes on these pages are too unclear to read. A sharper photo, straight from above and in good light, helps most.');
  }
  const { score, report, places } = readPdfScore(pages.map((p) => p.ink), title);
  // A page that leans or curls: each note goes back to where it is printed.
  for (const s of places.spots) {
    const staff = pages[s.page]?.staves.reduce<PictureInk['staves'][number] | null>((a, b) => (!a || Math.abs(b.y - s.y) < Math.abs(a.y - s.y) ? b : a), null);
    if (!staff) continue;
    const at = Math.max(0, Math.min(staff.mid.length - 1, Math.round((s.x - staff.x) / staff.step)));
    s.y += staff.mid[at] - staff.y;
  }
  return { score: asChoir(score), uneven: report.unevenBars, places, bars: score.bars?.length ?? 0 };
}
