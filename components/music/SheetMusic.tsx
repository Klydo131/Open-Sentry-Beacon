'use client';

// Real sheet music on the screen, with the music moving on it: a line where
// playing has got to, and a mark on each note played. The sheet is either the
// PDF somebody opened, its own pages, or notation drawn for a MusicXML score
// (lib/music/engrave.ts). What moves uses only the map both give
// (lib/music/sheet-map.ts).
//
// The line is moved by hand every frame, never through React, so a page of a
// thousand notes stays smooth on an old phone.

import { useCallback, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState, type Ref } from 'react';
import { MinusGlyph, PlusGlyph } from '@/components/Glyph';
import { loadPdfJs } from '@/lib/pdfjs';
import type { Engraved } from '@/lib/music/engrave';
import type { Mark } from '@/lib/music/practice';
import { NOTE_COLOUR } from '@/lib/music/notes';
import { momentAt, rowsFromPdf, sheetFromPdf, soundingAt, whereAt, wouldBeAt, type RowPiece, type SheetMap, type SheetSource, type SheetSpot } from '@/lib/music/sheet-map';

interface Viewport { width: number; height: number }
interface PdfPage {
  getViewport(o: { scale: number }): Viewport;
  render(o: { canvasContext: CanvasRenderingContext2D; viewport: Viewport }): { promise: Promise<void>; cancel(): void };
}
interface PdfDoc { getPage(n: number): Promise<PdfPage> }
interface PdfJs { getDocument(src: Record<string, unknown>): { promise: Promise<PdfDoc>; destroy(): Promise<void> } }

/** Clear space above the first line of music, for the buttons that float there. A phone on its side has none to spare. */
const clearAbove = () => (window.innerHeight > 480 ? 52 : 16);
/** A short tune is drawn larger, up to this, while it still fits. */
const LARGEST = 1.7;

/** The least space between two lines of a staff that reads well, in pixels. */
const READABLE = 4;

/** On an upright phone, printed lines are cut into rows with spaces at least this large. */
const ROW_SPACE = 5.4;

/** The most notes lit at once: a full chord in both hands and a choir over it. */
const LAMPS = 24;

const ZOOMS = [0.75, 1, 1.25, 1.5, 2] as const;

/**
 * On a phone turned on its side, how much smaller to draw so one whole line of
 * music, both hands, is on the screen at once. Never less than 0.6 of the size:
 * smaller than that nobody can read. `scale` turns the map into pixels.
 */
function fitting(map: SheetMap, scale: number, width: number, tall: number): number {
  if (typeof window === 'undefined' || width < window.innerHeight || window.innerHeight > 520) return 1;
  const sp = map.spots[0]?.sp ?? 0;
  const tallest = Math.max(1, ...map.systems.map((s) => s.bottom - s.top + 5 * sp)) * scale;
  return Math.min(1, Math.max(0.6, (Math.max(tall, window.innerHeight * 0.46) - clearAbove()) / tallest));
}

export interface SheetHandle {
  /**
   * Put the line at this moment, and light the notes sounding, or take both
   * off with null. `wide`: a band over the notes to play now. `only`: light
   * just these notes, those of the parts being practised.
   */
  show: (at: number | null, wide?: boolean, only?: readonly number[]) => void;
  /** A pencil line of what was sung: another point of it, or null to rub it out. */
  trace: (point: { at: number; midi: number } | null) => void;
}

export function SheetMusic({ source, rows = false, title, marks, onPick, handle, note, className = '' }: {
  source: SheetSource;
  /** Cut a PDF's lines into rows where the screen is narrow, instead of sliding it sideways. */
  rows?: boolean;
  title: string;
  marks?: readonly Mark[];
  /** A place on the sheet was tapped: the moment nearest it. */
  onPick?: (at: number) => void;
  handle?: Ref<SheetHandle>;
  /** Written by hand at the top of the page. */
  note?: string;
  className?: string;
}) {
  const scroller = useRef<HTMLDivElement>(null);
  const drawn = useRef<HTMLDivElement>(null);
  const head = useRef<HTMLDivElement>(null);
  const music = useRef<HTMLDivElement>(null);
  const pencil = useRef<SVGPathElement>(null);
  const lights = useRef<SVGGElement>(null);
  const [width, setWidth] = useState(0);
  const [tall, setTall] = useState(0);
  const [chosen, setZoom] = useState<number | null>(null);
  const [engraved, setEngraved] = useState<Engraved | null>(null);
  const [xmlMap, setXmlMap] = useState<SheetMap | null>(null);
  const [error, setError] = useState('');

  // The width there is, and again when the phone turns.
  useEffect(() => {
    const el = scroller.current;
    if (!el) return undefined;
    const fit = () => { setWidth(Math.max(200, el.clientWidth)); setTall(el.clientHeight); };
    fit();
    const watch = new ResizeObserver(fit);
    watch.observe(el);
    return () => watch.disconnect();
  }, []);

  // A PDF: its pages, cropped to the music, one under another.
  const page = useMemo(() => (source.kind === 'pdf' ? sheetFromPdf(source.places) : null), [source]);
  const cut = useMemo(
    () => (rows && source.kind === 'pdf' && width > 0 && width < 560 && window.innerHeight > width ? rowsFromPdf(source.places, width, ROW_SPACE * (chosen ?? 1)) : null),
    [rows, source, width, chosen],
  );
  const pdf = cut ?? page;
  // A page printed for a music stand is too small on an upright phone. Until
  // somebody chooses, it is enlarged to where the notes can be read, and
  // follows the music sideways.
  const usualZoom = useMemo(() => {
    const sp = pdf?.spots[0]?.sp;
    if (cut) return 1;
    return pdf && sp && width ? ZOOMS.find((z) => z >= 1 && (z * sp * width) / pdf.width >= READABLE) ?? 2 : 1;
  }, [pdf, cut, width]);
  const zoom = chosen ?? usualZoom;
  const scale = cut ? width / cut.width : pdf ? ((width * zoom) / pdf.width) * fitting(pdf, width / pdf.width, width, tall) : 1;

  // A score: drawn by the notation library, again at every width and zoom.
  useEffect(() => {
    if (source.kind !== 'xml' || !drawn.current) return undefined;
    let live = true;
    let made: Engraved | null = null;
    const el = drawn.current;
    setError('');
    setEngraved(null);
    setXmlMap(null);
    void import('@/lib/music/engrave')
      .then((m) => m.engrave(el, source.text))
      .then((e) => { if (live) { made = e; setEngraved(e); } else e.destroy(); })
      .catch(() => { if (live) setError('The sheet could not be drawn. Check the connection and open it again.'); });
    return () => { live = false; made?.destroy(); };
  }, [source]);
  useLayoutEffect(() => {
    if (!engraved || !width) return;
    try {
      // Notes a little smaller on a phone, so a line holds more than one bar.
      const usual = width < 520 ? 0.8 : 1;
      let map = engraved.draw(usual * zoom);
      const room = (scroller.current?.clientHeight ?? 0) - clearAbove();
      // Twice as large takes four times the height, near enough. Tried once,
      // and once smaller when that guess was too bold.
      const larger = Math.min(LARGEST, usual * Math.sqrt(room / Math.max(1, map.height)) * 0.95);
      if (map.height < room && larger > usual * 1.1) {
        map = engraved.draw(larger * zoom);
        if (map.height > room * Math.max(1, zoom * zoom)) map = engraved.draw(Math.max(usual, larger * 0.75) * zoom);
      }
      const fit = fitting(map, 1 / zoom, width, scroller.current?.clientHeight ?? 0);
      if (fit < 0.98) map = engraved.draw(usual * zoom * fit);
      setXmlMap(map);
    } catch {
      setError('This score could not be drawn as sheet music. It still plays.');
    }
  }, [engraved, width, zoom]);

  const map: SheetMap | null = pdf ?? xmlMap;
  // Music shorter than its paper stands towards the middle of it.
  const above = map ? Math.max(clearAbove(), (tall - map.height * scale) * 0.42) : clearAbove();

  const at = useRef<{ at: number | null; wide: boolean; sys: number }>({ at: null, wide: false, sys: -1 });
  // Each note lights where it is printed while it sounds, in the colour its key
  // has on the piano. Worked out only when a note starts or stops.
  const lit = useRef<{ map: SheetMap | null; from: number; until: number; spots: SheetSpot[] }>({ map: null, from: 0, until: 0, spots: [] });
  const light = useCallback((moment: number | null, only?: readonly number[]) => {
    const lamps = lights.current?.children;
    if (!lamps) return;
    let spots: SheetSpot[] = [];
    if (map && moment !== null) {
      const now = lit.current;
      if (now.map !== map || moment < now.from || moment >= now.until) lit.current = { map, from: moment, ...soundingAt(map, moment) };
      spots = only ? lit.current.spots.filter((s) => only.includes(s.midi)) : lit.current.spots;
    }
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    for (let i = 0; i < lamps.length; i++) {
      const lamp = lamps[i] as SVGEllipseElement;
      const s = spots[i];
      if (!s) { if (lamp.style.display !== 'none') lamp.style.display = 'none'; continue; }
      // It opens wide as the note is struck and settles while it is held.
      const struck = still || moment === null ? 0 : Math.max(0, 1 - (moment - s.at) / 0.3);
      const r = s.sp * (1 + 0.45 * struck * struck);
      lamp.style.display = '';
      lamp.setAttribute('cx', s.x.toFixed(1));
      lamp.setAttribute('cy', s.y.toFixed(1));
      lamp.setAttribute('rx', (r * 1.3).toFixed(2));
      lamp.setAttribute('ry', (r * 1.1).toFixed(2));
      lamp.setAttribute('fill', NOTE_COLOUR[((s.midi % 12) + 12) % 12]);
    }
  }, [map]);
  const show = useCallback((moment: number | null, wide = false, only?: readonly number[]) => {
    light(moment, only);
    const line = head.current;
    const box = scroller.current;
    if (!line) return;
    const place = map && moment !== null ? whereAt(map, moment) : null;
    if (!place || !map) { line.style.visibility = 'hidden'; at.current = { at: moment, wide, sys: -1 }; return; }
    const s = map.systems[place.sys];
    const lead = 2.6 * (map.spots[0]?.sp ?? 6) * scale;
    const w = 46 * Math.min(1.2, Math.max(0.7, scale));
    line.style.visibility = 'visible';
    line.dataset.sheetLine = wide ? 'here' : 'moving';
    line.style.width = `${w}px`;
    line.style.height = `${(s.bottom - s.top) * scale + 2 * lead}px`;
    line.style.transform = `translate(${place.x * scale - w / 2}px, ${s.top * scale - lead}px)`;
    if (box) {
      // A new line of music: bring it to the top. Along a wide one: keep up.
      const down = (music.current?.offsetTop ?? clearAbove()) - clearAbove();
      const top = down + s.top * scale - lead;
      const bottom = down + clearAbove() + s.bottom * scale + lead + 12;
      const out = top < box.scrollTop - 4 || bottom > box.scrollTop + box.clientHeight + 4;
      if (place.sys !== at.current.sys && out) box.scrollTo({ top: Math.max(0, top), behavior: 'auto' });
      const x = place.x * scale;
      if (box.scrollWidth > box.clientWidth + 2 && (x < box.scrollLeft + 24 || x > box.scrollLeft + box.clientWidth * 0.8)) {
        box.scrollLeft = Math.max(0, x - box.clientWidth * 0.2);
      }
    }
    at.current = { at: moment, wide, sys: place.sys };
  }, [map, scale, light]);
  // What was sung, as a pencil line over the notes. It starts again at a rest
  // and at each new line of music.
  const drawnTo = useRef<{ at: number; sys: number } | null>(null);
  const trace = useCallback((point: { at: number; midi: number } | null) => {
    const line = pencil.current;
    if (!line) return;
    if (!point || !map) { line.setAttribute('d', ''); drawnTo.current = null; return; }
    const under = wouldBeAt(map, point.at, Math.floor(point.midi));
    const over = wouldBeAt(map, point.at, Math.ceil(point.midi));
    const sys = whereAt(map, point.at)?.sys;
    if (!under || !over || sys === undefined) return;
    const y = under.y + (over.y - under.y) * (point.midi - Math.floor(point.midi));
    const last = drawnTo.current;
    const joins = last && last.sys === sys && point.at - last.at < 0.35 && point.at >= last.at;
    line.setAttribute('d', `${line.getAttribute('d') ?? ''}${joins ? 'L' : 'M'}${under.x.toFixed(1)} ${y.toFixed(1)}`);
    drawnTo.current = { at: point.at, sys };
  }, [map]);
  useImperativeHandle(handle, () => ({ show, trace }), [show, trace]);
  // Drawn again at another size, or on more paper or less: the line goes back
  // where it was, and its music back into view. A phone on its side has no
  // room for the page's title, so it opens on the first line of music.
  useEffect(() => {
    at.current.sys = -1;
    show(at.current.at, at.current.wide);
    if (at.current.at === null && map?.systems.length && scroller.current && window.innerHeight <= 480) scroller.current.scrollTop = map.systems[0].top * scale - 20;
  }, [show, tall, map, scale]);

  const pick = (event: React.MouseEvent<HTMLDivElement>) => {
    if (!onPick || !map) return;
    const box = event.currentTarget.getBoundingClientRect();
    const moment = momentAt(map, (event.clientX - box.left) / scale, (event.clientY - box.top) / scale);
    if (moment !== null) onPick(moment);
  };

  const zi = ZOOMS.indexOf(zoom as (typeof ZOOMS)[number]);
  return (
    <div className={`relative ${className}`} data-sheet={source.kind} data-sheet-ready={map ? '' : undefined}>
      <div ref={scroller} className="sheet-paper h-full overflow-auto overscroll-contain" tabIndex={0} role="group" aria-label={`Sheet music of ${title}`}>
        {note && <p className="teachers-line by-hand pencil px-3 pt-3 leading-snug" data-practice-teaches><span className="float-right h-11 w-24" aria-hidden />{note}</p>}
        <div ref={music} className="relative" style={{ marginTop: note && window.innerHeight > 480 ? 14 : above, ...(pdf ? { width: pdf.width * scale, height: pdf.height * scale } : {}) }} onClick={onPick ? pick : undefined}>
          {source.kind === 'pdf' && pdf && width > 0
            ? <PdfPages source={source} crop={page!.crop} tops={page!.pageTops} pieces={cut?.pieces} scale={scale} title={title} />
            : <div ref={drawn} />}
          {map && (
            <svg className="pointer-events-none absolute inset-0 h-full w-full overflow-visible mix-blend-multiply" aria-hidden data-sheet-lights>
              <g ref={lights} transform={`scale(${scale})`}>{Array.from({ length: LAMPS }, (_, i) => <ellipse key={i} style={{ display: 'none' }} />)}</g>
            </svg>
          )}
          {map && <Marks map={map} marks={marks ?? []} scale={scale} />}
          {map && (
            <svg className="pointer-events-none absolute inset-0 h-full w-full overflow-visible" aria-hidden>
              <g transform={`scale(${scale})`}><path ref={pencil} fill="none" stroke="#1d4ed8" strokeOpacity={0.75} strokeWidth={(map.spots[0]?.sp ?? 6) * 0.32} strokeLinecap="round" strokeLinejoin="round" data-sheet-voice /></g>
            </svg>
          )}
          <div ref={head} className="sheet-lamp pointer-events-none absolute left-0 top-0" style={{ visibility: 'hidden' }} data-sheet-line />
        </div>
        {error ? <p role="alert" className="p-4 text-center">{error}</p> : !map && <p role="status" className="p-4 text-center">Drawing the sheet…</p>}
      </div>
      <div className="sheet-size absolute right-2 top-2 flex rounded-full">
        <button type="button" className="tap-sm grid w-10 place-items-center rounded-full disabled:opacity-30" onClick={() => setZoom(ZOOMS[zi - 1])} disabled={zi <= 0} aria-label="Smaller notes"><MinusGlyph size={18} /></button>
        <button type="button" className="tap-sm grid w-10 place-items-center rounded-full disabled:opacity-30" onClick={() => setZoom(ZOOMS[zi + 1])} disabled={zi >= ZOOMS.length - 1} aria-label="Larger notes"><PlusGlyph size={18} /></button>
      </div>
    </div>
  );
}

/**
 * A mark on each note played. Told apart by shape as well as colour: a right
 * note is inked in, a missed one ringed in red pencil, a wrong one crossed.
 */
function Marks({ map, marks, scale }: { map: SheetMap; marks: readonly Mark[]; scale: number }) {
  const spots = useMemo(() => {
    const at = new Map<string, SheetMap['spots']>();
    for (const s of map.spots) {
      const key = `${Math.round(s.at * 960)}:${s.midi}`;
      at.set(key, [...(at.get(key) ?? []), s]);
    }
    return at;
  }, [map]);
  return (
    <svg className="pointer-events-none absolute inset-0 h-full w-full overflow-visible" aria-hidden data-sheet-marks>
      <g transform={`scale(${scale})`}>
        {marks.flatMap((m, i) => {
          const places = m.kind === 'wrong' ? [wouldBeAt(map, m.at, m.midi)] : spots.get(`${Math.round(m.at * 960)}:${m.midi}`) ?? [];
          return places.map((s, j) => {
            if (!s) return null;
            const r = s.sp * 0.62;
            if (m.kind === 'wrong') {
              return <path key={`${i}.${j}`} d={`M${s.x - r} ${s.y - r * 0.9}Q${s.x} ${s.y - r * 0.2} ${s.x + r * 1.1} ${s.y + r}M${s.x + r} ${s.y - r * 1.1}Q${s.x - r * 0.1} ${s.y} ${s.x - r} ${s.y + r * 0.9}`} fill="none" stroke="#c2281d" strokeWidth={s.sp * 0.26} strokeLinecap="round" data-mark="wrong" />;
            }
            return m.kind === 'right'
              ? <ellipse key={`${i}.${j}`} cx={s.x} cy={s.y} rx={r * 1.15} ry={r * 0.85} fill="#15803d" fillOpacity={0.85} transform={`rotate(-20 ${s.x} ${s.y})`} data-mark="right" />
              // Ringed the way a teacher rings it: past where it began.
              : <path key={`${i}.${j}`} d={ring(s.x, s.y, r * 1.75)} fill="none" stroke="#c2281d" strokeWidth={s.sp * 0.22} strokeLinecap="round" data-mark="missed" />;
          });
        })}
      </g>
    </svg>
  );
}

const ring = (x: number, y: number, r: number) => `M${x + r * 0.7} ${y - r * 0.85}C${x - r * 0.3} ${y - r * 1.5} ${x - r * 1.4} ${y - r * 0.5} ${x - r * 1.15} ${y + r * 0.35}C${x - r * 0.8} ${y + r * 1.4} ${x + r * 0.9} ${y + r * 1.2} ${x + r * 1.2} ${y + r * 0.1}C${x + r * 1.35} ${y - r * 0.7} ${x + r * 0.5} ${y - r * 1.25} ${x - r * 0.2} ${y - r * 1.1}`;

/** A PDF's pages, each drawn only when it is near the screen and let go when it is far. */
function PdfPages({ source, crop, tops, pieces, scale, title }: {
  source: Extract<SheetSource, { kind: 'pdf' }>;
  crop: { x: number; width: number };
  tops: number[];
  /** The pages in pieces, for a narrow screen. */
  pieces?: RowPiece[];
  scale: number;
  title: string;
}) {
  const [doc, setDoc] = useState<PdfDoc | null>(null);
  const byPage = useMemo(() => (pieces ? source.places.pages.map((_, i) => pieces.filter((x) => x.page === i)) : null), [pieces, source]);
  const [error, setError] = useState('');
  useEffect(() => {
    let live = true;
    let task: ReturnType<PdfJs['getDocument']> | null = null;
    void (async () => {
      try {
        const pdfjs = await loadPdfJs<PdfJs>();
        const data = new Uint8Array(await source.blob.arrayBuffer());
        if (!live) return;
        task = pdfjs.getDocument({ data, isEvalSupported: false, enableXfa: false, useSystemFonts: true, useWasm: false, disableAutoFetch: true, disableStream: true, verbosity: 0 });
        const opened = await task.promise;
        if (live) setDoc(opened);
      } catch {
        if (live) setError('The page could not be shown. It still plays.');
      }
    })();
    return () => { live = false; void task?.destroy().catch(() => {}); };
  }, [source]);
  if (error) return <p role="alert" className="p-4 text-center">{error}</p>;
  if (byPage) return <>{source.places.pages.map((p, i) => <PageInRows key={i} doc={doc} n={i + 1} width={p.width} pieces={byPage[i]} scale={scale} title={title} />)}</>;
  return (
    <>
      {source.places.pages.map((p, i) => (
        <SheetPage key={i} doc={doc} n={i + 1} left={-crop.x * scale} top={tops[i] * scale} width={p.width * scale} height={p.height * scale} clip={crop.width * scale} title={title} />
      ))}
    </>
  );
}

/** No page is drawn larger than this many pixels: a phone's memory. An ordinary page at its largest is 11 million. */
const PAGE_PIXELS = 12_000_000;

/** One page, drawn once out of sight and copied out in rows. Let go when it is far. */
function PageInRows({ doc, n, width, pieces, scale, title }: { doc: PdfDoc | null; n: number; width: number; pieces: RowPiece[]; scale: number; title: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(n === 1);
  useEffect(() => {
    if (!box.current) return undefined;
    const watch = new IntersectionObserver(([e]) => setNear(e.isIntersecting), { rootMargin: '700px 0px' });
    watch.observe(box.current);
    return () => watch.disconnect();
  }, []);
  useEffect(() => {
    if (!doc || !near) return undefined;
    let live = true;
    let job: { cancel(): void } | null = null;
    const whole = document.createElement('canvas');
    const canvases = [...(box.current?.querySelectorAll('canvas') ?? [])];
    void doc.getPage(n).then((p) => {
      if (!live) return;
      const base = p.getViewport({ scale: 1 });
      const wanted = scale * Math.min(window.devicePixelRatio || 1, 2) * (width / base.width);
      const viewport = p.getViewport({ scale: Math.min(wanted, Math.sqrt(PAGE_PIXELS / Math.max(1, base.width * base.height))) });
      const k = viewport.width / width;
      whole.width = Math.floor(viewport.width);
      whole.height = Math.floor(viewport.height);
      const ctx = whole.getContext('2d');
      if (!ctx) return;
      const r = p.render({ canvasContext: ctx, viewport });
      job = r;
      r.promise.then(() => {
        if (!live) return;
        pieces.forEach((piece, i) => {
          const c = canvases[i];
          if (!c) return;
          c.width = Math.round(piece.width * k);
          c.height = Math.round(piece.height * k);
          c.getContext('2d')?.drawImage(whole, piece.x * k, piece.y * k, piece.width * k, piece.height * k, 0, 0, c.width, c.height);
        });
        whole.width = 0;
      }, () => {});
    }, () => {});
    return () => { live = false; job?.cancel(); whole.width = 0; for (const c of canvases) { c.width = 0; c.height = 0; } };
  }, [doc, near, n, width, pieces, scale]);
  if (!pieces.length) return null;
  const top = pieces[0].top * scale;
  const last = pieces[pieces.length - 1];
  return (
    <div ref={box} className="absolute inset-x-0" style={{ top, height: (last.top + last.height) * scale - top }} role="img" aria-label={`${title}, page ${n}`} data-sheet-rows={pieces.length}>
      {near && pieces.map((p, i) => <canvas key={i} className="absolute max-w-none mix-blend-multiply" style={{ left: p.left * scale, top: p.top * scale - top, width: p.width * scale, height: p.height * scale }} />)}
    </div>
  );
}

function SheetPage({ doc, n, left, top, width, height, clip, title }: {
  doc: PdfDoc | null; n: number; left: number; top: number; width: number; height: number; clip: number; title: string;
}) {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [near, setNear] = useState(n === 1);
  useEffect(() => {
    if (!box.current) return undefined;
    const watch = new IntersectionObserver(([e]) => setNear(e.isIntersecting), { rootMargin: '700px 0px' });
    watch.observe(box.current);
    return () => watch.disconnect();
  }, []);
  useEffect(() => {
    if (!doc || !near) return undefined;
    let live = true;
    let job: { cancel(): void } | null = null;
    const c = canvas.current;
    void doc.getPage(n).then((page) => {
      if (!live || !c) return;
      const base = page.getViewport({ scale: 1 });
      const viewport = page.getViewport({ scale: (width / base.width) * Math.min(window.devicePixelRatio || 1, 2) });
      c.width = Math.floor(viewport.width);
      c.height = Math.floor(viewport.height);
      const ctx = c.getContext('2d');
      if (!ctx) return;
      const r = page.render({ canvasContext: ctx, viewport });
      job = r;
      r.promise.catch(() => {});
    }, () => {});
    return () => { live = false; job?.cancel(); if (c) { c.width = 0; c.height = 0; } };
  }, [doc, near, n, width]);
  return (
    <div ref={box} className="absolute left-0 overflow-hidden" style={{ top, width: clip, height }}>
      <canvas ref={canvas} className="absolute top-0 max-w-none mix-blend-multiply" style={{ left, width, height }} role="img" aria-label={`${title}, page ${n}`} />
    </div>
  );
}
