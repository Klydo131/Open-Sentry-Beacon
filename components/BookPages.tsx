'use client';

// A PDF as a book lying open: one page on a phone, two on a wide screen, and a
// page that is taken by its edge and turned over like paper (lib/page-turn.ts).
//
// From 23 December 2026: beside the scroll, and never in place of it.
//
// THE PAGE FOLLOWS THE FINGER. Turning starts where the page is touched, bends
// to where the finger goes, and finishes or falls back when it is let go. A
// button, an arrow key and a tap on the edge of the page do the same turn by
// themselves, so nobody has to be able to drag (docs/VISUAL-LANGUAGE.md).
//
// STILL PAGES ARE ELEMENTS, A MOVING ONE IS A DRAWING. Each page is drawn once
// to a canvas of its own and kept while it is near; only during a turn does one
// canvas over the book draw the sheet from those pictures. Nothing is drawn
// while somebody is reading.
//
// Nobody who has asked for less movement gets a turn: the next page is simply
// there.

import { useCallback, useEffect, useImperativeHandle, useLayoutEffect, useRef, useState, type Ref } from 'react';
import { PdfFound } from '@/components/PdfFound';
import { prefersLessMotion } from '@/lib/motion';
import { bendFor, carried, drawSheet, reach, type Picture, type Point } from '@/lib/page-turn';

interface Viewport { width: number; height: number }
interface PdfPage {
  getViewport(o: { scale: number }): Viewport;
  render(o: { canvasContext: CanvasRenderingContext2D; viewport: Viewport; transform?: number[] }): { promise: Promise<void>; cancel(): void };
  cleanup(): void;
}
export interface BookDoc { numPages: number; getPage(n: number): Promise<PdfPage> }

export interface BookHandle { turn: (dir: 1 | -1) => void }

/** The first page of what lies open at `n`. The cover is alone, then 2-3, 4-5. */
export const openAt = (n: number, two: boolean) => (!two || n <= 1 ? Math.max(1, n) : n % 2 === 0 ? n : n - 1);
/** The pages lying open there: left then right, null where there is none. */
export function pagesAt(first: number, two: boolean, total: number): [number | null, number | null] {
  if (!two) return [null, first];
  if (first <= 1) return [null, 1];
  return [first, first + 1 <= total ? first + 1 : null];
}
export function nextFrom(first: number, dir: 1 | -1, two: boolean, total: number): number | null {
  const to = dir === 1 ? (two ? (first === 1 ? 2 : first + 2) : first + 1) : two ? (first <= 2 ? 1 : first - 2) : first - 1;
  return to === first || to < 1 || to > total ? null : to;
}

interface Turning {
  dir: 1 | -1;
  to: number;
  /** Where the sheet is held, down its edge, and where that point is now. */
  holdY: number;
  at: Point;
  frame: number;
  /** Set while a finger has it: where the finger was put down. */
  held: { x: number; y: number; id: number; last: number; when: number; speed: number } | null;
}

/** How far each side's shade reaches from the spine, as a share of the page. */
function shadeSpine(ctx: CanvasRenderingContext2D, w: number, h: number, left: boolean) {
  const wide = w * 0.09;
  const g = ctx.createLinearGradient(left ? w : 0, 0, left ? w - wide : wide, 0);
  g.addColorStop(0, 'rgba(28,22,14,0.24)');
  g.addColorStop(0.35, 'rgba(28,22,14,0.08)');
  g.addColorStop(1, 'rgba(28,22,14,0)');
  ctx.fillStyle = g;
  ctx.fillRect(left ? w - wide : 0, 0, wide, h);
}

export function BookPages({ doc, first, two, zoom, look = '', onOpen, handle }: {
  doc: BookDoc;
  /** The first page lying open. */
  first: number;
  two: boolean;
  zoom: number;
  /** A word somebody looked for, marked on the pages. */
  look?: string;
  onOpen: (first: number) => void;
  handle: Ref<BookHandle>;
}) {
  const total = doc.numPages;
  const stage = useRef<HTMLDivElement>(null);
  const moving = useRef<HTMLCanvasElement>(null);
  const [size, setSize] = useState<{ w: number; h: number; sw: number; sh: number } | null>(null);
  const [turningNow, setTurningNow] = useState(false);

  // --- How big a page is: the largest that fits, in the shape of the first ----
  useEffect(() => {
    const el = stage.current?.parentElement;
    if (!el) return undefined;
    let ratio = 1.294;
    let live = true;
    const fit = () => {
      const cs = getComputedStyle(el);
      const sw = el.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      const sh = el.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
      const fitW = Math.min((sw - (two ? 24 : 12)) / (two ? 2 : 1), (sh - 8) / ratio);
      const w = Math.max(120, Math.round(fitW * zoom));
      setSize({ w, h: Math.round(w * ratio), sw, sh });
    };
    void doc.getPage(1).then((page) => {
      if (!live) return;
      const v = page.getViewport({ scale: 1 });
      ratio = v.height / v.width;
      fit();
    }, () => undefined);
    const watch = new ResizeObserver(fit);
    watch.observe(el);
    return () => { live = false; watch.disconnect(); };
  }, [doc, two, zoom]);

  // --- The pictures of the pages, drawn once and kept while they are near ------
  const drawn = useRef(new Map<number, { canvas: HTMLCanvasElement; ready: boolean; stop: () => void }>());
  const wOf = size?.w ?? 0;
  const hOf = size?.h ?? 0;
  /** What the kept pictures were drawn for. Another size, or another PDF, and they are drawn again. */
  const drawnFor = useRef<{ doc: BookDoc; key: string } | null>(null);
  const letGo = useCallback(() => {
    for (const p of drawn.current.values()) { p.stop(); p.canvas.width = 0; }
    drawn.current.clear();
  }, []);
  useEffect(() => letGo, [letGo]);

  const pageOf = useCallback((n: number | null) => {
    if (n === null || n < 1 || n > total || !wOf) return null;
    const key = `${wOf} ${hOf} ${two}`;
    if (drawnFor.current?.doc !== doc || drawnFor.current.key !== key) { letGo(); drawnFor.current = { doc, key }; }
    const have = drawn.current.get(n);
    if (have) return have;
    const canvas = document.createElement('canvas');
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', `Page ${n}`);
    // Sharp on a good screen, and never more than an old phone can hold.
    const dpr = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(5_000_000 / (wOf * hOf)));
    canvas.width = Math.round(wOf * dpr);
    canvas.height = Math.round(hOf * dpr);
    let stopped = false;
    let task: { cancel(): void } | null = null;
    const entry = { canvas, ready: false, stop: () => { stopped = true; task?.cancel(); } };
    drawn.current.set(n, entry);
    void doc.getPage(n).then(async (page) => {
      if (stopped) return;
      const v1 = page.getViewport({ scale: 1 });
      const scale = Math.min(canvas.width / v1.width, canvas.height / v1.height);
      const viewport = page.getViewport({ scale });
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      const job = page.render({ canvasContext: ctx, viewport, transform: [1, 0, 0, 1, (canvas.width - viewport.width) / 2, (canvas.height - viewport.height) / 2] });
      task = job;
      await job.promise;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      shadeSpine(ctx, canvas.width, canvas.height, two && n % 2 === 0);
      entry.ready = true;
      canvas.dataset.ready = 'true';
      page.cleanup();
    }).catch(() => undefined);
    return entry;
  }, [doc, total, two, wOf, hOf, letGo]);
  const picture = (n: number | null): Picture => { const p = pageOf(n); return p?.ready ? p.canvas : null; };

  // The next pages are drawn before they are asked for, so a turn has something
  // to show; pages far behind are let go.
  useEffect(() => {
    if (!wOf || turningNow) return undefined;
    const reachable = two ? 3 : 2;
    for (const [n, p] of drawn.current) {
      if (n < first - reachable - 1 || n > first + reachable + 2) { p.stop(); p.canvas.width = 0; drawn.current.delete(n); }
    }
    const t = setTimeout(() => { for (let n = first - (two ? 2 : 1); n <= first + reachable; n += 1) pageOf(n); }, 60);
    return () => clearTimeout(t);
  }, [first, two, wOf, pageOf, turningNow]);

  // --- The book lying still ----------------------------------------------------
  const [left, right] = pagesAt(first, two, total);
  const slots = useRef<Record<'left' | 'right', HTMLDivElement | null>>({ left: null, right: null });
  useLayoutEffect(() => {
    for (const [side, n] of [['left', left], ['right', right]] as const) {
      const slot = slots.current[side];
      const p = pageOf(n);
      if (slot && p && p.canvas.parentElement !== slot) slot.replaceChildren(p.canvas);
    }
  }, [left, right, pageOf]);

  /** Where the spine is, across the stage: the cover, and a last page alone, lie in the middle. */
  const spineFor = (f: number) => {
    if (!size) return 0;
    const across = Math.max(size.sw, size.w * (two ? 2 : 1));
    if (!two) return (across - size.w) / 2;
    const [l, r] = pagesAt(f, two, total);
    return across / 2 - (l === null ? size.w / 2 : r === null ? -size.w / 2 : 0);
  };
  const stackLeft = (f: number) => (two && f > 1 ? 2 + Math.min(8, Math.round((f / total) * 8)) : 0);
  const stackRight = (f: number) => (pagesAt(f, two, total)[1] !== null && f + (two ? 1 : 0) < total ? 2 + Math.min(8, Math.round((1 - f / total) * 8)) : 0);
  const top = size ? Math.max(4, (size.sh - size.h) / 2) : 0;

  // --- Turning -------------------------------------------------------------------
  const turning = useRef<Turning | null>(null);
  const slow = useRef(false);

  const draw = () => {
    const t = turning.current;
    const canvas = moving.current;
    const ctx = canvas?.getContext('2d');
    if (!t || !canvas || !ctx || !size) return;
    const { w, h } = size;
    const from = t.dir === 1 ? first : t.to;      // the earlier place in the book
    const to = t.dir === 1 ? t.to : first;
    const [aLeft, aRight] = pagesAt(from, two, total);
    const [bLeft, bRight] = pagesAt(to, two, total);
    const gone = Math.min(1, Math.max(0, (w - t.at.x) / (2 * w)));
    const spine = spineFor(from) + (spineFor(to) - spineFor(from)) * gone;
    const dpr = canvas.width / canvas.clientWidth;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(dpr, 0, 0, dpr, spine * dpr, top * dpr);
    const lying = (n: number | null, x: number) => {
      if (n === null) return;
      const p = picture(n);
      ctx.save();
      ctx.translate(x, 0);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, w, h);
      if (p) ctx.drawImage(p, 0, 0, w, h);
      ctx.restore();
    };
    const stack = (x: number, wide: number) => {
      ctx.fillStyle = '#e2ddd2';
      ctx.fillRect(x, 2, wide, h - 4);
    };
    const mix = (a: number, b: number) => a + (b - a) * gone;
    stack(w, mix(stackRight(from), stackRight(to)));
    if (two && aLeft !== null) stack(-w - mix(stackLeft(from), stackLeft(to)), mix(stackLeft(from), stackLeft(to)));
    lying(aLeft, -w);
    lying(bRight, 0);
    const bend = bendFor(w, h, t.holdY, t.at);
    if (bend) drawSheet(ctx, w, h, bend, picture(aRight), two ? picture(bLeft) : null);
    else lying(aRight, 0);
  };
  const drawNow = useRef(draw);
  drawNow.current = draw;

  const finish = (landed: boolean) => {
    const t = turning.current;
    if (!t) return;
    cancelAnimationFrame(t.frame);
    turning.current = null;
    if (landed) onOpen(t.to);
    setTurningNow(false);
  };

  const begin = (dir: 1 | -1, holdY: number): Turning | null => {
    if (turning.current) finish(true);
    const to = nextFrom(first, dir, two, total);
    if (to === null || !size) return null;
    const canvas = moving.current;
    const box = stage.current;
    if (!canvas || !box) return null;
    const cw = box.clientWidth;
    const ch = box.clientHeight;
    // Fewer dots while it moves, on a phone that was found to be slow at it.
    const dpr = Math.min(window.devicePixelRatio || 1, slow.current ? 1 : 2, Math.sqrt(4_000_000 / (cw * ch)));
    canvas.width = Math.round(cw * dpr);
    canvas.height = Math.round(ch * dpr);
    const t: Turning = { dir, to, holdY, at: { x: dir === 1 ? size.w : -size.w, y: holdY }, frame: 0, held: null };
    turning.current = t;
    setTurningNow(true);
    draw();
    return t;
  };

  /** Carry the page the rest of the way by itself: over, or back to where it was. */
  const settle = (over: boolean, whole = false) => {
    const t = turning.current;
    if (!t || !size) return;
    t.held = null;
    const { w, h } = size;
    const forward = t.dir === 1 ? over : !over;
    const start = { ...t.at };
    const end = forward ? -w : w;
    const far = Math.abs(start.x - end) / (2 * w);
    const long = whole ? 720 : 200 + 340 * far;
    let began = 0;
    let frames = 0;
    const step = (now: number) => {
      if (turning.current !== t) return;
      began ||= now;
      const k = Math.min(1, (now - began) / long);
      if (whole) t.at = carried(w, h, t.holdY, forward ? k : 1 - k);
      else {
        const e = 1 - (1 - k) ** 3;
        t.at = reach(w, h, t.holdY, { x: start.x + (end - start.x) * e, y: start.y + (t.holdY - start.y) * e });
      }
      frames += 1;
      if (k >= 1) {
        if (whole) slow.current = frames < long / 28;
        finish(over);
        return;
      }
      drawNow.current();
      t.frame = requestAnimationFrame(step);
    };
    t.frame = requestAnimationFrame(step);
  };

  const turn = (dir: 1 | -1) => {
    if (prefersLessMotion() || !size) {
      const to = nextFrom(first, dir, two, total);
      if (to !== null) onOpen(to);
      return;
    }
    // A second press while a page is still going over: that one lands, this one starts.
    if (turning.current) { waiting.current = dir; finish(true); return; }
    if (begin(dir, size.h * 0.94)) settle(true, true);
  };
  const waiting = useRef<1 | -1 | 0>(0);
  const turnNow = useRef(turn);
  turnNow.current = turn;
  useEffect(() => {
    if (!waiting.current) return;
    const dir = waiting.current;
    waiting.current = 0;
    turnNow.current(dir);
  }, [first]);
  useImperativeHandle(handle, () => ({ turn: (dir) => turnNow.current(dir) }), []);
  useEffect(() => () => { if (turning.current) cancelAnimationFrame(turning.current.frame); }, []);
  // A phone turned on its side in the middle of a turn: the page lands.
  useEffect(() => { if (turning.current) finish(false); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [wOf, hOf]);

  // --- By hand -------------------------------------------------------------------
  const down = useRef<{ x: number; y: number; id: number; when: number } | null>(null);
  const byHand = zoom <= 1;
  const onDown = (e: React.PointerEvent) => {
    if (!byHand || !size || (e.pointerType === 'mouse' && e.button !== 0) || !e.isPrimary) { down.current = null; return; }
    down.current = { x: e.clientX, y: e.clientY, id: e.pointerId, when: e.timeStamp };
  };
  const onMove = (e: React.PointerEvent) => {
    const d = down.current;
    if (!d || !size || e.pointerId !== d.id) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    let t = turning.current;
    if (!t?.held) {
      if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(dy)) return;
      if (prefersLessMotion()) return;
      const box = stage.current!.getBoundingClientRect();
      const holdY = Math.min(size.h, Math.max(0, d.y - box.top - top));
      t = begin(dx < 0 ? 1 : -1, holdY);
      if (!t) { down.current = null; return; }
      t.held = { x: d.x, y: d.y, id: d.id, last: e.clientX, when: e.timeStamp, speed: 0 };
      try { stage.current!.setPointerCapture(e.pointerId); } catch { /* the finger has already gone */ }
    }
    const held = t.held!;
    const gap = Math.max(1, e.timeStamp - held.when);
    held.speed = held.speed * 0.6 + ((e.clientX - held.last) / gap) * 0.4;
    held.last = e.clientX;
    held.when = e.timeStamp;
    // One page fills the screen, so a finger has half as far to go as the page.
    const pull = two ? 1 : 1.5;
    t.at = reach(size.w, size.h, t.holdY, { x: (t.dir === 1 ? size.w : -size.w) + dx * pull, y: t.holdY + dy });
    cancelAnimationFrame(t.frame);
    t.frame = requestAnimationFrame(() => drawNow.current());
  };
  const onUp = (e: React.PointerEvent) => {
    const d = down.current;
    down.current = null;
    const t = turning.current;
    if (!d || !size) return;
    const dx = e.clientX - d.x;
    if (t?.held) {
      const along = t.dir === 1 ? -1 : 1;
      const quick = t.held.speed * along;
      settle(e.type !== 'pointercancel' && (quick > 0.35 || (quick > -0.2 && dx * along > size.w * (two ? 0.5 : 0.28))));
      return;
    }
    if (e.type === 'pointercancel') return;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(e.clientY - d.y)) { turnNow.current(dx < 0 ? 1 : -1); return; }
    // A tap on the outer edge of the page, where a thumb already is.
    if (Math.hypot(dx, e.clientY - d.y) < 8 && e.timeStamp - d.when < 500) {
      const box = stage.current!.getBoundingClientRect();
      const x = (e.clientX - box.left) / box.width;
      if (x > 0.8) turnNow.current(1);
      else if (x < 0.2) turnNow.current(-1);
    }
  };

  const across = size ? Math.max(size.sw, size.w * (two ? 2 : 1) + (zoom > 1 ? 24 : 0)) : undefined;
  return (
    <div
      ref={stage}
      data-book
      className="relative mx-auto select-none"
      style={{ width: across, height: size ? Math.max(size.sh, size.h + 8) : '100%', touchAction: byHand ? 'pan-y pinch-zoom' : 'auto', cursor: byHand ? 'grab' : undefined }}
      onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}
    >
      {size && (
        <div style={{ position: 'absolute', left: spineFor(first), top, height: size.h, visibility: turningNow ? 'hidden' : undefined }}>
          <span aria-hidden className="book-stack" style={{ left: size.w, width: stackRight(first) }} />
          <span aria-hidden className="book-stack" style={{ right: size.w, width: stackLeft(first) }} />
          {left !== null && (
            <div className="book-leaf" data-pdf-page={left} style={{ right: 0, width: size.w, height: size.h }}>
              <div ref={(el) => { slots.current.left = el; }} className="h-full" />
              {look && <PdfFound doc={doc} page={left} look={look} shape={size.h / size.w} />}
            </div>
          )}
          {right !== null && (
            <div className="book-leaf" data-pdf-page={right} style={{ left: 0, width: size.w, height: size.h }}>
              <div ref={(el) => { slots.current.right = el; }} className="h-full" />
              {look && <PdfFound doc={doc} page={right} look={look} shape={size.h / size.w} />}
            </div>
          )}
        </div>
      )}
      <canvas ref={moving} aria-hidden data-book-turning={turningNow || undefined} className="pointer-events-none absolute inset-0 h-full w-full" style={{ visibility: turningNow ? undefined : 'hidden' }} />
    </div>
  );
}
