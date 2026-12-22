// Where the music is on the sheet: from a moment in the piece to a place on
// the page, and back. Pure arithmetic, no browser, so tests/practice.mjs runs it.
//
// Two kinds of sheet give one map. A PDF's comes from reading its print
// (lib/music/pdf-score.ts, PdfPlaces); a MusicXML score's from the notation
// drawn for it (lib/music/engrave.ts). Everything that moves on the sheet, the
// line that follows the music and the marks on right and wrong notes, uses
// only this.

import type { PdfPlaces } from '@/lib/music/pdf-score';

export type SheetSource =
  | { kind: 'xml'; text: string }
  | { kind: 'pdf'; blob: Blob; places: PdfPlaces };

export interface SheetSystem { x0: number; x1: number; top: number; bottom: number }
export interface SheetPlace { at: number; x: number; sys: number }
/** A note's head on the page, sounding from `at` to `to`. */
export interface SheetSpot { at: number; to: number; midi: number; x: number; y: number; sp: number }

/** A whole piece laid out on one long sheet, in its own units. */
export interface SheetMap {
  width: number;
  height: number;
  systems: SheetSystem[];
  /** In time order, one to a moment on each system. */
  places: SheetPlace[];
  spots: SheetSpot[];
}

export interface Crop { x: number; width: number }

/** The gap left between a PDF's pages, in page points. */
export const PAGE_GAP = 8;

/**
 * The part of a PDF's width with music on it. Paper margins are a quarter of a
 * phone's screen, so they are left off and the notes drawn that much larger.
 */
export function cropOf(places: PdfPlaces): Crop {
  const wide = Math.max(...places.pages.map((p) => p.width), 1);
  if (!places.systems.length) return { x: 0, width: wide };
  // Room on the left for the parts' names and the brace.
  const left = Math.max(0, Math.min(...places.systems.map((s) => s.x0)) - 46);
  const right = Math.min(wide, Math.max(...places.systems.map((s) => s.x1)) + 10);
  return right - left > 50 ? { x: left, width: right - left } : { x: 0, width: wide };
}

/** A PDF's pages, one under another, as one sheet. */
export function sheetFromPdf(places: PdfPlaces): SheetMap & { crop: Crop; pageTops: number[] } {
  const crop = cropOf(places);
  const pageTops: number[] = [];
  let y = 0;
  for (const p of places.pages) { pageTops.push(y); y += p.height + PAGE_GAP; }
  return {
    crop,
    pageTops,
    width: crop.width,
    height: Math.max(0, y - PAGE_GAP),
    systems: places.systems.map((s) => ({ x0: s.x0 - crop.x, x1: s.x1 - crop.x, top: s.top + pageTops[s.page], bottom: s.bottom + pageTops[s.page] })),
    places: tidyPlaces(places.places.map((p) => ({ ...p, x: p.x - crop.x }))),
    spots: places.spots.map((s) => ({ at: s.at, to: s.to, midi: s.midi, x: s.x - crop.x, y: s.y + pageTops[s.page], sp: s.sp })),
  };
}

/** A piece of a printed page, and where it goes on the sheet. Page points and sheet units are the same size. */
/** More pieces than this is no real score on a phone: the page is shown whole instead. */
export const PIECES_MAX = 1500;
export interface RowPiece { page: number; x: number; y: number; width: number; height: number; left: number; top: number }

/**
 * The same music for a phone held upright: each printed line cut at its bar
 * lines into rows that fit across, its clef and key set again before each, so
 * nobody has to slide a page sideways while playing from it. The spaces of the
 * staff are at least `sp` pixels on a screen `wide` pixels across. Null where
 * the printed lines fit as they are, or the page did not say where to cut.
 */
export function rowsFromPdf(places: PdfPlaces, wide: number, sp: number): (SheetMap & { pieces: RowPiece[] }) | null {
  const unit = places.spots[0]?.sp;
  if (!unit || !(wide > 0) || !places.systems.length || places.systems.some((s) => !s.cuts?.length)) return null;
  const room = (wide * unit) / sp;
  const crop = cropOf(places);
  if (crop.width <= room * 1.02) return null;
  const lines = places.systems.map((s) => {
    const xs = [crop.x, ...s.cuts.slice(1).map((c) => c.x), Math.min(s.x1 + 0.5 * unit, crop.x + crop.width)];
    const signs = { x: s.x0 - 0.3 * unit, width: s.signsEnd - s.x0 + 0.6 * unit };
    const before = (bar: number) => (bar > 0 && s.signs.some((k) => xs[bar] < k.to) ? signs.width : 0);
    // A bar line belongs to the row it ends; the next row begins just after it.
    const start = (bar: number) => xs[bar] + (bar > 0 ? 0.35 * unit : 0);
    const across = (a: number, b: number) => before(a) + xs[b] + 0.35 * unit - start(a);
    const breaks = (most: number) => {
      const out = [0];
      for (let b = 1; b < xs.length; b++) if (across(out[out.length - 1], b) > most && b - 1 > out[out.length - 1]) out.push(b - 1);
      return out;
    };
    // As few rows as will do, and those as even as they can be.
    const least = breaks(room).length;
    let low = 0;
    let high = room;
    for (let i = 0; i < 12; i++) { const mid = (low + high) / 2; if (breaks(mid).length <= least) high = mid; else low = mid; }
    const from = breaks(high);
    return { s, signs, rows: from.map((a, i) => ({ a, b: from[i + 1] ?? xs.length - 1 })), xs, before, start, across };
  });
  const width = Math.max(room * 0.8, ...lines.flatMap((l) => l.rows.map((r) => l.across(r.a, r.b))));
  const map: SheetMap & { pieces: RowPiece[] } = { width, height: 0, systems: [], places: [], spots: [], pieces: [] };
  let y = 0;
  lines.forEach(({ s, signs, rows, xs, before, start, across }, sys) => {
    const height = s.to - s.from;
    const down = (py: number) => py - s.from + y;
    const own = places.places.filter((p) => p.sys === sys);
    const heads = places.spots.filter((p) => p.page === s.page && p.y >= s.from && p.y <= s.to);
    rows.forEach(({ a, b }) => {
      const left = before(a);
      const x = start(a);
      const w = across(a, b) - left;
      const over = (px: number) => px - x + left;
      const here = (px: number) => px >= (a ? xs[a] : -Infinity) && px < (b === xs.length - 1 ? Infinity : xs[b]);
      // A staff whose clef or key has changed since is not given the old one.
      // Staves side by side that still hold theirs are one piece.
      if (left) for (let i = 0; i < s.signs.length; i++) {
        if (xs[a] >= s.signs[i].to) continue;
        const top = i ? s.signs[i - 1].y : s.from;
        while (i + 1 < s.signs.length && xs[a] < s.signs[i + 1].to) i++;
        map.pieces.push({ page: s.page, x: signs.x, y: top, width: left, height: s.signs[i].y - top, left: 0, top: down(top) });
      }
      map.pieces.push({ page: s.page, x, y: s.from, width: w, height, left, top: y });
      const row = map.systems.length;
      map.systems.push({ x0: 0, x1: left + w, top: down(s.top), bottom: down(s.bottom) });
      for (const p of own) if (here(p.x)) map.places.push({ at: p.at, x: over(p.x), sys: row });
      for (const p of heads) if (here(p.x)) map.spots.push({ at: p.at, to: p.to, midi: p.midi, x: over(p.x), y: down(p.y), sp: p.sp });
      y += height + unit;
    });
  });
  map.height = y - unit;
  // A page built to be broken is left whole.
  const sound = map.pieces.length <= PIECES_MAX && map.pieces.every((p) => [p.x, p.y, p.left, p.top].every(Number.isFinite) && p.width > 0 && p.height > 0 && p.width <= room * 4 && p.height < 1e5);
  if (!sound) return null;
  map.places = tidyPlaces(map.places);
  map.spots.sort((a, b) => a.at - b.at);
  return map;
}

/** One place to a moment, in order: the leftmost, where parts are a hair apart. */
export function tidyPlaces(places: SheetPlace[]): SheetPlace[] {
  const out: SheetPlace[] = [];
  for (const p of [...places].sort((a, b) => a.at - b.at || a.sys - b.sys || a.x - b.x)) {
    const last = out[out.length - 1];
    if (last && Math.abs(last.at - p.at) < 1e-3) continue;
    // Time only moves right along a system; a misread place that goes back is dropped.
    if (last && last.sys === p.sys && p.x <= last.x) continue;
    if (last && p.sys < last.sys) continue;
    out.push(p);
  }
  return out;
}

/** Where a moment is: between two notes it is that share of the way across. */
export function whereAt(map: SheetMap, at: number): { x: number; sys: number } | null {
  const { places, systems } = map;
  if (!places.length) return null;
  let low = 0;
  let high = places.length - 1;
  if (at <= places[0].at) return { x: places[0].x, sys: places[0].sys };
  while (low < high) {
    const mid = (low + high + 1) >> 1;
    if (places[mid].at <= at + 1e-9) low = mid; else high = mid - 1;
  }
  const here = places[low];
  const next = places[low + 1];
  if (!next) return { x: here.x, sys: here.sys };
  const share = (at - here.at) / Math.max(1e-6, next.at - here.at);
  const to = next.sys === here.sys ? next.x : systems[here.sys]?.x1 ?? here.x;
  return { x: here.x + (to - here.x) * Math.min(1, Math.max(0, share)), sys: here.sys };
}

/** The moment nearest a tap on the sheet: the system tapped, then the note nearest across it. */
export function momentAt(map: SheetMap, x: number, y: number): number | null {
  let sys = -1;
  let best = Infinity;
  map.systems.forEach((s, i) => {
    const d = y < s.top ? s.top - y : y > s.bottom ? y - s.bottom : 0;
    if (d < best) { best = d; sys = i; }
  });
  let at: number | null = null;
  best = Infinity;
  for (const p of map.places) {
    if (p.sys !== sys) continue;
    const d = Math.abs(p.x - x);
    if (d < best) { best = d; at = p.at; }
  }
  return at;
}

/** The notes sounding at a moment, and the next moment at which that changes. */
export function soundingAt(map: SheetMap, at: number): { spots: SheetSpot[]; until: number } {
  const spots: SheetSpot[] = [];
  let until = Infinity;
  for (const s of map.spots) {
    if (s.at > at + 1e-6) until = Math.min(until, s.at);
    else if (s.to > at + 1e-6) { spots.push(s); until = Math.min(until, s.to); }
  }
  return { spots, until };
}

/** Lines and spaces above C-1 in the ordinary way of writing each black key. */
const STEP = [0, 0, 1, 1, 2, 3, 3, 4, 4, 5, 5, 6];
const lineOf = (midi: number) => 7 * Math.floor(midi / 12) + STEP[((midi % 12) + 12) % 12];

/**
 * Where a note that is not on the page would be written, so a wrong note can
 * be shown where it was played: measured from the nearest printed note on
 * the same system.
 */
export function wouldBeAt(map: SheetMap, at: number, midi: number): SheetSpot | null {
  const here = whereAt(map, at);
  if (!here) return null;
  const s = map.systems[here.sys];
  let near: SheetSpot | null = null;
  let best = Infinity;
  for (const spot of map.spots) {
    if (s && (spot.y < s.top - 12 * spot.sp || spot.y > s.bottom + 12 * spot.sp)) continue;
    const d = Math.abs(spot.midi - midi) + 2 * Math.abs(spot.at - at);
    if (d < best) { best = d; near = spot; }
  }
  if (!near) return null;
  return { at, to: at, midi, x: here.x, y: near.y - ((lineOf(midi) - lineOf(near.midi)) * near.sp) / 2, sp: near.sp };
}
