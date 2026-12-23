'use client';

// Reading a PDF inside the app, full screen.
//
// A PDF kept on the device could only be downloaded, and on an Android phone a
// download is saved to a folder with nothing shown, so it looked as though the
// file would not open. This draws each page with pdf.js (lib/pdfjs.ts, loaded
// only now) as the reader scrolls to it, and lets a page go again once it is
// far away, so a long book does not fill an old phone's memory.
//
// OR AS A BOOK (components/BookPages.tsx), with pages that turn over like paper.
//
// OR AS WORDS (components/PdfWords.tsx): one page's writing, large, in a column.
// AND FIND (components/PdfFind.tsx): a word, a chapter, a bookmark, a page.
//
// With a `bookId` it opens where it was left (lib/reading-place.ts).
//
// Nothing in the PDF runs: pages are drawn to a canvas, its scripts and forms
// are ignored, and eval is off.

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { CloseGlyph, MinusGlyph, PlusGlyph, SearchGlyph } from '@/components/Glyph';
import { PdfFind } from '@/components/PdfFind';
import { PdfFound } from '@/components/PdfFound';
import { PdfWords, WORD_SIZES, type PassageTool } from '@/components/PdfWords';
import { BookPages, nextFrom, openAt, pagesAt, type BookDoc, type BookHandle } from '@/components/BookPages';
import type { WordsDoc } from '@/lib/pdf-words';
import { loadPdfJs, openPdf } from '@/lib/pdfjs';
import { keepPlace, readPlace } from '@/lib/reading-place';

interface Viewport { width: number; height: number }
interface PdfPage {
  getViewport(o: { scale: number }): Viewport;
  render(o: { canvasContext: CanvasRenderingContext2D; viewport: Viewport }): { promise: Promise<void>; cancel(): void };
  cleanup(): void;
}
interface PdfDoc { numPages: number; getPage(n: number): Promise<PdfPage> }

const ZOOMS = [0.75, 1, 1.25, 1.5, 2, 2.5] as const;

function Page({ doc, n, width, zoom, shape, look }: { doc: PdfDoc; n: number; width: number; zoom: number; shape: number; look: string }) {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  // The first page's shape until its own is known, so going to a page lands on it.
  const [ratio, setRatio] = useState(shape);
  const [near, setNear] = useState(n <= 2);

  useEffect(() => {
    let live = true;
    void doc.getPage(n).then((page) => {
      const v = page.getViewport({ scale: 1 });
      if (live) setRatio(v.height / v.width);
    });
    return () => { live = false; };
  }, [doc, n]);

  useEffect(() => {
    const el = box.current;
    if (!el) return undefined;
    const watch = new IntersectionObserver(([e]) => setNear(e.isIntersecting), { rootMargin: '900px 0px' });
    watch.observe(el);
    return () => watch.disconnect();
  }, []);

  const cssWidth = Math.round(width * zoom);
  useEffect(() => {
    if (!near || !cssWidth) return undefined;
    let task: { cancel(): void } | null = null;
    let live = true;
    void doc.getPage(n).then((page) => {
      const c = canvas.current;
      if (!live || !c) return;
      const base = page.getViewport({ scale: 1 });
      const tall = cssWidth * (base.height / base.width);
      // Never more than an old phone can hold, whatever shape a page says it is.
      const dpr = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(12_000_000 / Math.max(1, cssWidth * tall)));
      const viewport = page.getViewport({ scale: (cssWidth / base.width) * dpr });
      c.width = Math.floor(viewport.width);
      c.height = Math.floor(viewport.height);
      const ctx = c.getContext('2d');
      if (!ctx) return;
      const job = page.render({ canvasContext: ctx, viewport });
      task = job;
      job.promise.then(() => page.cleanup(), () => {});
    });
    return () => {
      live = false;
      task?.cancel();
      // Far away again: give the memory back.
      const c = canvas.current;
      if (c) { c.width = 0; c.height = 0; }
    };
  }, [doc, n, near, cssWidth]);

  return (
    <div
      ref={box}
      className="relative mx-auto bg-[#ffffff] shadow-md"
      style={{ width: cssWidth, height: Math.round(cssWidth * ratio) }}
      data-pdf-page={n}
    >
      <canvas ref={canvas} className="block h-full w-full" aria-label={`Page ${n}`} role="img" />
      {look && near && <PdfFound doc={doc} page={n} look={look} shape={ratio} />}
    </div>
  );
}

/**
 * `note` says something about the file above its pages, such as why its notes
 * could not be read. `bookId` is the file's own id on this device: with it, the
 * place and the bookmarks are kept. `tools` are what the room that opened it can
 * do with a passage.
 */
export function PdfReader({ blob, title, note, bookId, tools, onClose }: {
  blob: Blob; title: string; note?: string; bookId?: string; tools?: PassageTool[]; onClose: () => void;
}) {
  const [doc, setDoc] = useState<PdfDoc | null>(null);
  const [error, setError] = useState('');
  const [zoom, setZoom] = useState(1);
  const [page, setPage] = useState(1);
  const [shape, setShape] = useState(1.3);
  const [width, setWidth] = useState(0);
  // READ LIKE A BOOK is an option, kept for next time.
  const [book, setBook] = useState(false);
  const [words, setWords] = useState(false);
  const [big, setBig] = useState(1);
  const [spread, setSpread] = useState(false);
  const [finding, setFinding] = useState(false);
  const [look, setLook] = useState('');
  const [marks, setMarks] = useState<number[]>([]);
  /** A line about what just happened, with the way back from it. */
  const [said, setSaid] = useState<{ words: string; go?: number; label?: string; press?: () => void } | null>(null);
  /** Words typed and not kept yet: nothing puts them away without asking. */
  const unkept = useRef(false);
  const leave = (then: () => void) => {
    if (!unkept.current) { then(); return; }
    setSaid({ words: 'Your words are not kept yet.', label: 'Leave anyway', press: () => { unkept.current = false; then(); } });
  };
  const close = () => leave(onClose);
  const closeNow = useRef(close);
  closeNow.current = close;
  useEffect(() => {
    try {
      if (localStorage.getItem('hb-pdf-book') === '1') setBook(true);
      const n = Number(localStorage.getItem('hb-pdf-words-size') ?? '1');
      if (Number.isInteger(n) && WORD_SIZES[n]) setBig(n);
    } catch { /* a private window */ }
  }, []);
  const scroller = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const findRef = useRef<HTMLButtonElement>(null);
  const pages = useRef<BookHandle>(null);
  const total = doc?.numPages ?? 1;

  useEffect(() => {
    let live = true;
    let file: ReturnType<typeof openPdf<PdfDoc>> | null = null;
    (async () => {
      try {
        const pdfjs = await loadPdfJs();
        const data = new Uint8Array(await blob.arrayBuffer());
        if (!live) return;
        file = openPdf<PdfDoc>(pdfjs, data);
        const opened = await file.doc;
        const v = (await opened.getPage(1)).getViewport({ scale: 1 });
        if (!live) return;
        setShape(v.height / v.width);
        setDoc(opened);
        const place = bookId ? readPlace(bookId, opened.numPages) : null;
        if (place) setMarks(place.marks);
        if (place && place.page > 1) {
          setSaid({ words: `You were on page ${place.page}.`, go: 1, label: 'Start again' });
          goTo.current(place.page);
        }
      } catch {
        if (live) setError('This PDF could not be opened here. Try Download, or ask whoever sent it for a fresh copy.');
      }
    })();
    return () => { live = false; file?.end(); };
  }, [blob, bookId]);

  useEffect(() => { if (doc && bookId) keepPlace(bookId, { page, marks }); }, [doc, bookId, page, marks]);
  useEffect(() => {
    if (!said) return undefined;
    const t = setTimeout(() => setSaid(null), 9000);
    return () => clearTimeout(t);
  }, [said]);

  // Fit the page to the screen's width, and again when the phone turns.
  useEffect(() => {
    const el = scroller.current;
    if (!el) return undefined;
    const fit = () => {
      // Two pages side by side where they are bigger that way: a computer, a
      // tablet on its side. A phone on its side too, or half the screen is empty.
      setSpread(el.clientWidth >= 900 || (el.clientWidth > 600 && el.clientWidth > el.clientHeight * 1.25));
      setWidth(Math.max(240, Math.min(el.clientWidth - 24, 900)));
    };
    fit();
    const watch = new ResizeObserver(fit);
    watch.observe(el);
    return () => watch.disconnect();
  }, []);

  const findingNow = useRef(false);
  findingNow.current = finding;
  const closeFind = () => { setFinding(false); findRef.current?.focus({ preventScroll: true }); };
  useEffect(() => {
    closeRef.current?.focus();
    const key = (e: KeyboardEvent) => {
      // The keys everybody already knows for finding a word, on a computer.
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') { e.preventDefault(); setFinding(true); requestAnimationFrame(() => document.querySelector<HTMLElement>('[data-pdf-find] input')?.focus()); return; }
      if (e.key !== 'Escape' || e.defaultPrevented) return;
      e.preventDefault();
      if (findingNow.current) closeFind(); else closeNow.current();
    };
    window.addEventListener('keydown', key);
    const before = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', key); document.body.style.overflow = before; };
  }, []);

  // The page counter names the page at the top of the screen.
  const track = () => {
    const el = scroller.current;
    // On the way to a page: a late scroll from before must not say otherwise.
    if (!el || book || words || going.current) return;
    const line = el.scrollTop + el.clientHeight * 0.25;
    let current = 1;
    let on: HTMLElement | null = null;
    for (const p of el.querySelectorAll<HTMLElement>('[data-pdf-page]')) {
      if (p.offsetTop <= line) { current = Number(p.dataset.pdfPage); on = p; }
      else break;
    }
    // At the very end the last page cannot reach the top; it is still the one being read.
    if (el.scrollTop > 0 && el.scrollTop + el.clientHeight >= el.scrollHeight - 4) current = total;
    if (on) spot.current = { page: Number(on.dataset.pdfPage), down: (el.scrollTop - on.offsetTop) / Math.max(1, on.offsetHeight) };
    setPage(current);
  };

  // THE PLACE BEING READ, kept when the page changes size under it: a phone
  // turned on its side, Find opened beside it, or a larger page.
  const spot = useRef({ page: 1, down: 0 });
  const going = useRef(false);
  const toSpot = () => {
    const el = scroller.current;
    const p = el?.querySelector<HTMLElement>(`[data-pdf-page="${spot.current.page}"]`);
    if (el && p) el.scrollTop = p.offsetTop + spot.current.down * p.offsetHeight - (spot.current.down === 0 ? 8 : 0);
  };
  const scrolling = !book && !words;
  const scrollTo = (n: number) => {
    spot.current = { page: n, down: 0 };
    going.current = true;
    requestAnimationFrame(() => requestAnimationFrame(() => { toSpot(); going.current = false; }));
  };
  useLayoutEffect(() => { if (scrolling) toSpot(); }, [width, zoom, scrolling]);
  const goTo = useRef<(n: number) => void>(() => undefined);
  goTo.current = (n) => { setPage(n); if (scrolling) scrollTo(n); };
  const jump = (n: number, found = '') => {
    const from = page;
    setLook(found);
    setFinding(false);
    goTo.current(n);
    setSaid(from === n ? null : { words: `Page ${n}.`, go: from, label: `Back to page ${from}` });
    scroller.current?.focus({ preventScroll: true });
  };

  const open = openAt(page, spread);
  const shown = book && !words ? pagesAt(open, spread, total).filter((n): n is number => n !== null) : [page];
  const label = shown.length === 2 ? `${shown[0]}\u2013${shown[1]}` : `${shown[0]}`;
  const turn = (dir: 1 | -1) => {
    if (words) setPage((p) => Math.min(total, Math.max(1, p + dir)));
    else pages.current?.turn(dir);
  };
  const canTurn = (dir: 1 | -1) => (words ? page + dir >= 1 && page + dir <= total : nextFrom(open, dir, spread, total) !== null);
  const turnRef = useRef(turn);
  turnRef.current = turn;
  useEffect(() => {
    if (scrolling) return undefined;
    const key = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest?.('input,textarea,[data-pdf-find]')) return;
      if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); turnRef.current(1); }
      if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); turnRef.current(-1); }
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [scrolling]);

  const toggleBook = () => {
    const on = !book;
    setBook(on);
    try { localStorage.setItem('hb-pdf-book', on ? '1' : '0'); } catch { /* a private window */ }
    if (!on) scrollTo(open);
  };
  const toggleWords = () => leave(() => {
    const on = !words;
    setWords(on);
    if (!on && !book) scrollTo(page);
  });

  const zi = ZOOMS.indexOf(zoom as (typeof ZOOMS)[number]);
  const size = (dir: 1 | -1) => {
    if (words) {
      const next = Math.min(WORD_SIZES.length - 1, Math.max(0, big + dir));
      setBig(next);
      try { localStorage.setItem('hb-pdf-words-size', String(next)); } catch { /* a private window */ }
      return;
    }
    setZoom(ZOOMS[Math.min(ZOOMS.length - 1, Math.max(0, zi + dir))]);
  };
  const canSize = (dir: 1 | -1) => (words ? !!WORD_SIZES[big + dir] : !!ZOOMS[zi + dir]);

  return (
    <div role="dialog" aria-modal="true" aria-label={`Reading ${title}`} className="fixed inset-0 z-[80] pdf-desk flex flex-col" data-pdf-reader>
      <div className="flex items-center gap-1 bg-navy px-2 py-1.5 pt-[calc(0.375rem+env(safe-area-inset-top,0px))] text-white">
        <p className="pdf-title">{title}</p>
        {doc && (
          <>
            <button type="button" aria-pressed={words} onClick={toggleWords} data-words-toggle className="pdf-bar-button tap-sm">
              {words ? 'Picture' : 'Words'}
            </button>
            {!words && (
              <button type="button" aria-pressed={book} onClick={toggleBook} data-book-toggle className="pdf-bar-button tap-sm">
                {book ? 'Scroll' : 'Book'}
              </button>
            )}
            <button ref={findRef} type="button" aria-expanded={finding} onClick={() => setFinding(!finding)} data-find-toggle
              className="tap-sm grid w-11 shrink-0 place-items-center rounded-full hover:bg-white/10" aria-label="Find in this book: a word, a chapter or a bookmark">
              <SearchGlyph size={20} />
            </button>
          </>
        )}
        <button ref={closeRef} type="button" className="tap-sm grid w-11 shrink-0 place-items-center rounded-full hover:bg-white/10"
          onClick={close} aria-label="Close the reader">
          <CloseGlyph size={20} />
        </button>
      </div>
      {note && <p role="status" data-pdf-note className="bg-amber-50 px-4 py-2 text-sm text-amber-900">{note}</p>}
      <div role="status" data-pdf-said>
        {said && (
          <p className="pdf-said">
            <span className="min-w-0 flex-1">{said.words}</span>
            {(said.go || said.press) && <button type="button" className="pdf-tool tap-sm" onClick={() => { setSaid(null); if (said.press) { said.press(); return; } goTo.current(said.go!); setLook(''); }}>{said.label}</button>}
          </p>
        )}
      </div>
      <div className="relative flex min-h-0 flex-1">
        <div ref={scroller} onScroll={track} tabIndex={-1} className={`relative min-h-0 min-w-0 flex-1 overflow-auto overscroll-contain outline-none ${words ? '' : 'px-3 py-3'}`}>
          {error ? (
            <p role="alert" className="mx-auto mt-10 max-w-md rounded-2xl bg-white p-4 text-center text-navy">{error}</p>
          ) : !doc ? (
            <p role="status" className="mt-10 text-center text-white/80">Opening…</p>
          ) : words ? (
            <PdfWords doc={doc as unknown as WordsDoc} page={page} size={WORD_SIZES[big]} look={look} tools={tools} onSay={(w) => setSaid({ words: w })} onUnkept={(is) => { unkept.current = is; }} />
          ) : book ? (
            <BookPages doc={doc as BookDoc} first={open} two={spread} zoom={zoom} look={look} onOpen={setPage} handle={pages} />
          ) : (
            <div className="flex flex-col gap-3">
              {Array.from({ length: doc.numPages }, (_, i) => (
                <Page key={i} doc={doc} n={i + 1} width={width} zoom={zoom} shape={shape} look={look} />
              ))}
            </div>
          )}
        </div>
        {finding && doc && (
          <PdfFind
            doc={doc as unknown as WordsDoc} page={page} marks={marks} onGo={jump} onClose={closeFind}
            onMark={(n) => setMarks((m) => (m.includes(n) ? m.filter((x) => x !== n) : [...m, n].sort((a, b) => a - b)))}
          />
        )}
      </div>
      {doc && (
        <div className="flex items-center justify-between gap-1 bg-navy px-3 py-2 pb-[calc(0.5rem+env(safe-area-inset-bottom,0px))] text-white" data-pdf-bar data-book-bar={scrolling ? undefined : true}>
          {!scrolling && (
            <button type="button" className="pdf-turn tap" onClick={() => turn(-1)} disabled={!canTurn(-1)}>Previous</button>
          )}
          <span className="mx-auto flex items-center">
            <button type="button" className="tap-sm grid w-11 place-items-center rounded-full hover:bg-white/10 disabled:opacity-40" onClick={() => size(-1)} disabled={!canSize(-1)} aria-label="Smaller">
              <MinusGlyph size={20} />
            </button>
            <span className="whitespace-nowrap px-1 text-center text-sm tabular-nums text-white/85" aria-live="polite">{label} of {total}</span>
            <button type="button" className="tap-sm grid w-11 place-items-center rounded-full hover:bg-white/10 disabled:opacity-40" onClick={() => size(1)} disabled={!canSize(1)} aria-label="Larger">
              <PlusGlyph size={20} />
            </button>
          </span>
          {!scrolling && (
            <button type="button" className="pdf-turn tap" onClick={() => turn(1)} disabled={!canTurn(1)}>Next</button>
          )}
        </div>
      )}
    </div>
  );
}
