// From a music PDF's ink (lib/music/pdf-ink.ts) to a Score the room can play
// and explain: staves, clefs, keys, times, notes, rhythms, voices, ties,
// words, loudness and tempo.
//
// Chosen by the owner on 6 October 2026, after being told plainly that no
// reader of printed music is perfect, the paid ones included. This one reads
// the PDFs that notation programs export with a music font it knows (SMuFL, or
// one in lib/music/pdf-fonts.ts) or with its symbols drawn as outlines it
// knows: there, every symbol is at an exact place, so the reading is geometry,
// not guesswork. How well it does is measured, not assumed:
// tests/the-music-room.mjs reads PDFs engraved from scores whose notes are
// known, and counts what it gets right.
//
// What it does not read yet, and says so: repeats (it plays straight through,
// as the MusicXML reader does), lyrics beyond the first verse, cross-staff
// notes, and older music fonts with a layout of their own. Grace notes are
// left out on purpose: they take no time of their own.

import type { Glyph, PageInk, Stroke, Words } from '@/lib/music/pdf-ink';
import { TEMPO_WORDS } from '@/lib/music/musicxml';
import type { Score, ScoreLine, ScoreMark, ScoreNote } from '@/lib/music/musicxml';

export class PdfScoreError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'PdfScoreError';
  }
}

// ---- THE SYMBOLS (SMuFL code points) ---------------------------------------

const CLEF: Record<number, { step: number; octave: number }> = {
  0xe050: { step: 4, octave: 4 }, // G clef: its curl sits on G4
  0xe052: { step: 4, octave: 3 }, // G clef, octave below (tenor)
  0xe053: { step: 4, octave: 5 }, // G clef, octave above
  0xe062: { step: 3, octave: 3 }, // F clef: its dots either side of F3
  0xe064: { step: 3, octave: 2 }, // F clef, octave below
  0xe065: { step: 3, octave: 4 }, // F clef, octave above
  0xe05c: { step: 0, octave: 4 }, // C clef: its middle on C4
};
/** Diamonds: a string touched, not pressed. Alone it is the note to play; with an ordinary note, only where to touch. */
const DIAMOND: Record<number, number> = { 0xe0d8: 4, 0xe0d9: 2, 0xe0db: 1 };
const HEAD: Record<number, number> = { 0xe0a0: 8, 0xe0a2: 4, 0xe0a3: 2, 0xe0a4: 1, ...DIAMOND };
const REST: Record<number, number> = { 0xe4e2: 8, 0xe4e3: 4, 0xe4e4: 2, 0xe4e5: 1, 0xe4e6: 0.5, 0xe4e7: 0.25, 0xe4e8: 0.125 };
const FLAG: Record<number, number> = { 0xe240: 1, 0xe241: 1, 0xe242: 2, 0xe243: 2, 0xe244: 3, 0xe245: 3, 0xe246: 4, 0xe247: 4 };
const ACCIDENTAL: Record<number, number> = { 0xe260: -1, 0xe261: 0, 0xe262: 1, 0xe263: 2, 0xe264: -2 };
const DOT = 0xe1e7;
const TIME_DIGIT = (cp: number) => (cp >= 0xe080 && cp <= 0xe089 ? cp - 0xe080 : null);
const COMMON = 0xe08a;
const CUT = 0xe08b;
const DYNAMIC_LETTER: Record<number, string> = { 0xe520: 'p', 0xe521: 'm', 0xe522: 'f', 0xe523: 'r', 0xe524: 's', 0xe525: 'z', 0xe526: 'n' };
const DYNAMIC_WORD: Record<number, string> = {
  0xe527: 'pppppp', 0xe528: 'ppppp', 0xe529: 'pppp', 0xe52a: 'ppp', 0xe52b: 'pp', 0xe52c: 'mp', 0xe52d: 'mf', 0xe52e: 'pf',
  0xe52f: 'ff', 0xe530: 'fff', 0xe531: 'ffff', 0xe532: 'fffff', 0xe533: 'ffffff', 0xe534: 'fp', 0xe535: 'fz', 0xe536: 'sf',
  0xe537: 'sfp', 0xe538: 'sfpp', 0xe539: 'sfz', 0xe53a: 'sfzp', 0xe53b: 'sffz', 0xe53c: 'rf', 0xe53d: 'rfz',
};
/** The metronome's note, in quarter notes: ♩ = 1, half = 2, eighth = ½. */
const METRONOME: Record<number, number> = { 0xeca3: 2, 0xeca5: 1, 0xeca7: 0.5, 0xeca6: 1, 0xeca4: 2, 0xeca8: 0.5, 0xe1d3: 2, 0xe1d5: 1, 0xe1d7: 0.5 };
const DOTTED_METRONOME = 0xecb7;

const STEP_PC = [0, 2, 4, 5, 7, 9, 11];
const SHARP_ORDER = [3, 0, 4, 1, 5, 2, 6]; // F C G D A E B, as steps
const FLAT_ORDER = [6, 2, 5, 1, 4, 0, 3]; // B E A D G C F

// ---- THE PAGE'S GEOMETRY -----------------------------------------------------

interface Staff {
  page: number;
  /** y of the top and bottom lines; y grows down the page. */
  top: number;
  bottom: number;
  /** The distance between two lines. */
  sp: number;
  x0: number;
  x1: number;
}

/** Staves: five horizontal lines, evenly spaced, side by side. */
export function findStaves(strokes: Stroke[], page = 0): Staff[] {
  const flat = strokes.filter((s) => Math.abs(s.y1 - s.y2) < 0.3 && Math.abs(s.x2 - s.x1) >= 12);
  // Lines at the same height, joined across the bars they were drawn in.
  const rows = new Map<number, { y: number; x0: number; x1: number }[]>();
  for (const s of flat) {
    const y = (s.y1 + s.y2) / 2;
    const key = Math.round(y * 4);
    const list = rows.get(key) ?? [];
    list.push({ y, x0: Math.min(s.x1, s.x2), x1: Math.max(s.x1, s.x2) });
    rows.set(key, list);
  }
  const lines: { y: number; x0: number; x1: number }[] = [];
  for (const list of rows.values()) {
    list.sort((a, b) => a.x0 - b.x0);
    let cur = { ...list[0] };
    for (const seg of list.slice(1)) {
      if (seg.x0 <= cur.x1 + 2) cur.x1 = Math.max(cur.x1, seg.x1);
      else { lines.push(cur); cur = { ...seg }; }
    }
    lines.push(cur);
  }
  lines.sort((a, b) => a.y - b.y || a.x0 - b.x0);
  const used = new Set<number>();
  const staves: Staff[] = [];
  for (let i = 0; i < lines.length; i++) {
    if (used.has(i)) continue;
    stillTime();
    const first = lines[i];
    // The next four lines below, each the same distance on, over the same width.
    const chain = [i];
    let gap = 0;
    for (let j = i + 1; j < lines.length && chain.length < 5; j++) {
      if (used.has(j)) continue;
      const prev = lines[chain[chain.length - 1]];
      const line = lines[j];
      const d = line.y - prev.y;
      // They are in order down the page, so nothing further can be the next line.
      if (d > (gap ? 1.2 * gap : 16)) break;
      const overlap = Math.min(line.x1, first.x1) - Math.max(line.x0, first.x0);
      // As long as each other, too: a short line for a high note, or part of a
      // slur, can sit exactly where a sixth line would.
      if (overlap < 0.8 * Math.max(first.x1 - first.x0, line.x1 - line.x0)) continue;
      if (d < 2) continue;
      if (!gap) { gap = d; chain.push(j); continue; }
      if (Math.abs(d - gap) <= 0.08 * gap) chain.push(j);
    }
    if (chain.length === 5) {
      chain.forEach((k) => used.add(k));
      const ys = chain.map((k) => lines[k].y);
      staves.push({ page, top: ys[0], bottom: ys[4], sp: (ys[4] - ys[0]) / 4, x0: first.x0, x1: first.x1 });
    }
  }
  return staves.sort((a, b) => a.top - b.top);
}

/** Staves joined into systems by the line that opens them. */
export function systemsOf(staves: Staff[], strokes: Stroke[]): Staff[][] {
  const vertical = strokes.filter((s) => Math.abs(s.x1 - s.x2) < 0.3);
  const systems: Staff[][] = [];
  let current: Staff[] = [];
  for (const staff of staves) {
    const prev = current[current.length - 1];
    const joined = prev && Math.abs(prev.x0 - staff.x0) < 2 && vertical.some((v) => {
      const top = Math.min(v.y1, v.y2);
      const bottom = Math.max(v.y1, v.y2);
      return Math.abs(v.x1 - staff.x0) < 1.5 && top <= prev.top + 0.5 && bottom >= staff.top - 0.5;
    });
    if (prev && !joined) { systems.push(current); current = []; }
    current.push(staff);
  }
  if (current.length) systems.push(current);
  return systems;
}

/**
 * The upright lines that are barlines, or pieces of one: some programs draw a
 * barline in one piece on each staff and another in each gap. Every piece runs
 * from a staff's outer line to a staff's outer line, which a stem hardly ever
 * does; one that does is told by its thickness, where the two differ.
 */
export function barlinesOf(strokes: Stroke[], staves: Staff[]): Set<Stroke> {
  const edges = staves.flatMap((st) => [st.top, st.bottom]).sort((a, b) => a - b);
  const sp = staves[0]?.sp ?? 5;
  const atEdge = (y: number) => edges.some((e) => near(e, y, 0.15 * sp));
  const found = new Set<Stroke>();
  const widths = new Map<number, number>();
  for (const s of strokes) {
    if (!near(s.x1, s.x2, 0.3) || Math.abs(s.y2 - s.y1) < 1.8 * sp) continue;
    stillTime();
    if (atEdge(s.y1) && atEdge(s.y2)) found.add(s);
    else widths.set(Math.round(s.width * 50), (widths.get(Math.round(s.width * 50)) ?? 0) + 1);
  }
  const stem = [...widths].reduce((a, b) => (b[1] > a[1] ? b : a), [0, 0])[0] / 50;
  const heavier = [...found].filter((s) => s.width > 1.2 * stem);
  if (heavier.length * 2 > found.size) for (const s of found) if (near(s.width, stem, 0.1 * stem)) found.delete(s);
  return found;
}

// ---- READING ONE STAFF -------------------------------------------------------

interface Head {
  x: number;
  y: number;
  /** Staff position: 0 the bottom line, 1 the space above it. */
  pos: number;
  value: number;
  /** 1 a stem going up, -1 down, 0 none (a whole note). */
  dir: 1 | -1 | 0;
  stemX: number | null;
  /** Its stem's far end, where flags and beams are. */
  tip: number | null;
  dots: number;
  alter: number | null;
  midi?: number;
  diamond?: boolean;
  /** One head with a stem each way: a note two voices share. */
  shared?: boolean;
}

interface Event {
  x: number;
  heads: Head[];
  length: number;
  rest: boolean;
  voice: 1 | 2;
  /** A rest's height, which says whose rest it is. */
  y?: number;
  /** In its bar while the bar is timed, then from the piece's beginning. */
  start?: number;
  /** A third or fourth voice's note, sounding with this one of its own stem's way. */
  beside?: Event;
}

const near = (a: number, b: number, d: number) => Math.abs(a - b) <= d;

function headWidth(sp: number) {
  return 1.18 * sp;
}

/** One staff's notes, measured against its own lines. */
export function readStaff(staff: Staff, glyphs: Glyph[], strokes: Stroke[], shapes: PageInk['shapes'], clefIn: Clef | null, keyIn: number, barlines: Set<Stroke> = barlinesOf(strokes, [staff])) {
  const { sp, bottom } = staff;
  const posOf = (y: number) => Math.round((bottom - y) / (sp / 2));
  const mine = glyphs.filter((g) => g.y >= staff.top - 6 * sp && g.y <= bottom + 6 * sp && g.x >= staff.x0 - 2 && g.x <= staff.x1 + 2);
  const sorted = [...mine].sort((a, b) => a.x - b.x);

  // Clef, key and time, at the start of the staff.
  let clef = clefIn;
  const firstHeadX = sorted.find((g) => HEAD[g.cp] !== undefined || REST[g.cp] !== undefined)?.x ?? staff.x1;
  for (const g of sorted) {
    if (g.x > firstHeadX) break;
    const c = CLEF[g.cp];
    if (c) clef = { ...c, pos: posOf(g.y) };
  }
  const clefX = sorted.find((g) => CLEF[g.cp])?.x ?? staff.x0;
  const timeGlyphs = sorted.filter((g) => g.x < firstHeadX && (TIME_DIGIT(g.cp) !== null || g.cp === COMMON || g.cp === CUT));
  // The key signature: sharps or flats after the clef. The first note's own
  // sharp can sit in the same gap; it is the one with a note at its height
  // just to its right.
  const ownSign = (a: Glyph) => sorted.some((h) => HEAD[h.cp] !== undefined && h.x > a.x && h.x - a.x < 2.6 * sp && near(h.y, a.y, 0.3 * sp));
  const keyGlyphs = sorted.filter((g) => g.x > clefX && g.x < (timeGlyphs[0]?.x ?? firstHeadX) && ACCIDENTAL[g.cp] !== undefined && ACCIDENTAL[g.cp] !== 0 && !ownSign(g));
  const signsEnd = Math.max(clefX + 2.8 * sp, ...keyGlyphs.map((g) => g.x + 1.2 * sp));
  let key = keyIn;
  if (keyGlyphs.length) key = keyGlyphs.length * Math.sign(ACCIDENTAL[keyGlyphs[0].cp]);
  const timeOf = (list: Glyph[]): Meter | null => {
    if (list.some((g) => g.cp === COMMON)) return { beats: 4, beatType: 4 };
    if (list.some((g) => g.cp === CUT)) return { beats: 2, beatType: 2 };
    const mid = (staff.top + bottom) / 2;
    const num = (part: Glyph[]) => Number(part.sort((a, b) => a.x - b.x).map((g) => TIME_DIGIT(g.cp)).join(''));
    const beats = num(list.filter((g) => g.y < mid));
    const beatType = num(list.filter((g) => g.y >= mid));
    return beats > 0 && [1, 2, 4, 8, 16, 32].includes(beatType) ? { beats, beatType } : null;
  };
  // Printed again before the first note, as after a bar that holds only grace notes: the last one counts.
  const lastTime = timeGlyphs.filter((g) => g.x > timeGlyphs[timeGlyphs.length - 1].x - 4 * sp);
  const time = lastTime.length ? timeOf(lastTime) : null;
  // A change of time later on: its figures, wherever they stand on the staff.
  const changes: { x: number; time: Meter }[] = [];
  const later = sorted.filter((g) => g.x >= firstHeadX && (TIME_DIGIT(g.cp) !== null || g.cp === COMMON || g.cp === CUT));
  for (let i = 0; i < later.length;) {
    let j = i + 1;
    while (j < later.length && later[j].x - later[j - 1].x < 1.5 * sp) j++;
    const t = timeOf(later.slice(i, j));
    if (t) changes.push({ x: later[i].x, time: t });
    i = j;
  }
  if (!clef) return null;

  // Barlines: vertical lines the height of the staff.
  const across = strokes
    .filter((s) => near(s.x1, s.x2, 0.3) && Math.min(s.y1, s.y2) <= staff.top + 0.5 && Math.max(s.y1, s.y2) >= bottom - 0.5 && s.x1 > staff.x0 + 2 * sp);
  const proper = across.filter((s) => barlines.has(s));
  // A long stem crosses the staff as well, and must not stand in for the barline beside it.
  const bars = (proper.length ? proper : across)
    .map((s) => s.x1)
    .sort((a, b) => a - b)
    .filter((x, i, all) => i === 0 || x - all[i - 1] > 1.5 * sp);

  // A clef changed on the way, as when a pianist's left hand climbs: the notes
  // after it are read by it.
  const clefs: { x: number; clef: Clef }[] = [{ x: -Infinity, clef }];
  for (const g of sorted) if (g.x > firstHeadX && CLEF[g.cp]) clefs.push({ x: g.x, clef: { ...CLEF[g.cp], pos: posOf(g.y) } });

  // A key changed on the way: sharps or flats in a key signature's own order,
  // straight after a barline, and none of them belonging to a note.
  const keysAlong: { x: number; key: number }[] = [{ x: -Infinity, key }];
  for (const bar of bars) {
    const run: Glyph[] = [];
    for (const g of sorted) {
      if (g.x <= bar || CLEF[g.cp]) continue;
      if (ACCIDENTAL[g.cp] === undefined || ownSign(g) || g.x - (run[run.length - 1]?.x ?? bar) > 2.5 * sp) break;
      run.push(g);
    }
    if (!run.length) continue;
    const at = lastAt(clefs, run[0].x).clef;
    const steps = (list: Glyph[]) => list.map((g) => (stepOf(posOf(g.y), at) % 7 + 7) % 7);
    const inOrder = (list: Glyph[], order: number[]) => steps(list).every((k, i) => k === order[i]);
    // Naturals first, to cancel the old key, then the new one.
    const signs = run.filter((g) => ACCIDENTAL[g.cp] !== 0);
    const kind = signs.length ? ACCIDENTAL[signs[0].cp] : 0;
    if (Math.abs(kind) > 1 || signs.some((g) => ACCIDENTAL[g.cp] !== kind)) continue;
    const before = keysAlong[keysAlong.length - 1].key;
    if (signs.length ? inOrder(signs, kind > 0 ? SHARP_ORDER : FLAT_ORDER) : run.length === Math.abs(before)) keysAlong.push({ x: run[0].x, key: kind * signs.length });
  }

  // Stems: vertical lines from a notehead, at least nearly two spaces long (a
  // second voice below the staff can have one that short).
  const stems = strokes.filter((s) => near(s.x1, s.x2, 0.3) && Math.abs(s.y2 - s.y1) >= 1.8 * sp && !barlines.has(s));
  const w = headWidth(sp);
  const heads: Head[] = [];
  /** Which way a chord's stem points, asked once a stem. */
  const waysOf = new Map<Stroke, 1 | -1>();
  for (const g of sorted) {
    const value = HEAD[g.cp];
    if (value === undefined) continue;
    stillTime();
    const head: Head = { x: g.x, y: g.y, pos: posOf(g.y), value, dir: 0, stemX: null, tip: null, dots: 0, alter: null, ...(DIAMOND[g.cp] ? { diamond: true } : {}) };
    let shared: Head | null = null;
    if (value <= 2) {
      // A stem up starts at the head's right edge and goes up; down, its left
      // edge and goes down. Where two voices share a staff, a note can reach
      // the other voice's stem too: it takes the one that starts nearest it.
      const fit = (s: Stroke, up: boolean) => Math.abs((up ? Math.max(s.y1, s.y2) : Math.min(s.y1, s.y2)) - g.y);
      const ups = stems.filter((s) => near(s.x1, g.x + w, 0.35 * sp) && fit(s, true) <= 1.2 * sp && Math.min(s.y1, s.y2) < g.y - sp);
      const downs = stems.filter((s) => near(s.x1, g.x, 0.35 * sp) && fit(s, false) <= 1.2 * sp && Math.max(s.y1, s.y2) > g.y + sp);
      const best = (list: Stroke[], up: boolean) => list.reduce<Stroke | undefined>((a, s) => (!a || fit(s, up) < fit(a, up) ? s : a), undefined);
      let up = best(ups, true);
      let down = best(downs, false);
      // Two voices on one note share its head: a stem up and a stem down, both
      // starting right at it. Each voice sings it.
      if (up && down && fit(up, true) <= 0.45 * sp && fit(down, false) <= 0.45 * sp) {
        if (heads.slice(-8).some((h) => h.shared && near(h.x, g.x, 0.2 * sp) && near(h.y, g.y, 0.2 * sp))) continue;
        shared = { ...head, shared: true, dir: -1, stemX: down.x1, tip: Math.max(down.y1, down.y2) };
        head.shared = true;
        down = undefined;
      }
      if (up && down) {
        if (fit(down, false) < fit(up, true)) up = undefined;
        else down = undefined;
      }
      const stem = up ?? down;
      if (stem) {
        head.dir = up ? 1 : -1;
        head.stemX = stem.x1;
        head.tip = up ? Math.min(stem.y1, stem.y2) : Math.max(stem.y1, stem.y2);
      } else {
        // In a chord, only the end note sits at the stem's end; the others
        // sit along it, on either side of it (a second is written beside).
        const along = stems.find((s) => (near(s.x1, g.x + w, 0.35 * sp) || near(s.x1, g.x, 0.35 * sp))
          && g.y >= Math.min(s.y1, s.y2) - 0.6 * sp && g.y <= Math.max(s.y1, s.y2) + 0.6 * sp);
        if (along) {
          const top = Math.min(along.y1, along.y2);
          const bot = Math.max(along.y1, along.y2);
          // The stem sticks out past the chord at the end its flags are on,
          // so the whole chord says which way it points, not this one note.
          let way = waysOf.get(along);
          if (!way) {
            let high = Infinity;
            let low = -Infinity;
            for (const o of sorted) {
              if (HEAD[o.cp] === undefined || o.y < top - 0.6 * sp || o.y > bot + 0.6 * sp) continue;
              if (!near(along.x1, o.x + w, 0.35 * sp) && !near(along.x1, o.x, 0.35 * sp)) continue;
              high = Math.min(high, o.y);
              low = Math.max(low, o.y);
            }
            way = high - top > bot - low ? 1 : -1;
            waysOf.set(along, way);
          }
          head.dir = way;
          head.stemX = along.x1;
          head.tip = head.dir === 1 ? top : bot;
        }
      }
    }
    // Dots: just right of the head, on its line or in the space above.
    const dots = sorted.filter((d) => d.cp === DOT && d.x > g.x + w * 0.9 && d.x < g.x + w + 1.6 * sp && near(d.y, g.y, 0.6 * sp));
    head.dots = Math.min(2, new Set(dots.map((d) => Math.round(d.x))).size);
    // An accidental just left of the head, at its height.
    // Another sign in the way pushes it further out.
    const signs = sorted.filter((a) => ACCIDENTAL[a.cp] !== undefined && a.x < g.x && a.x > g.x - 5 * sp);
    const acc = signs.filter((a) => near(a.y, g.y, 0.3 * sp) && (a.x > g.x - 2.6 * sp
      || (signs.some((b) => b.x > a.x + 0.4 * sp && b.x < a.x + 2 * sp && b.x > g.x - 3 * sp && near(b.y, a.y, 3 * sp))
        && !sorted.some((h) => HEAD[h.cp] !== undefined && h.x > a.x && h.x < g.x - 1.6 * sp && near(h.y, a.y, 3 * sp))))).pop();
    if (acc && !keyGlyphs.includes(acc)) head.alter = ACCIDENTAL[acc.cp];
    heads.push(head);
    if (shared) heads.push({ ...shared, dots: head.dots, alter: head.alter });
  }

  // How many beams or flags each stem carries: an eighth has one.
  const strokesAtTip = (h: Head) => {
    if (h.stemX === null || h.tip === null || h.value !== 1) return 0;
    const flag = sorted.find((f) => FLAG[f.cp] !== undefined && near(f.x, h.stemX!, 0.5 * sp) && near(f.y, h.tip!, 1.6 * sp));
    if (flag) return FLAG[flag.cp];
    // A beam slopes, so where it crosses this stem is worked out along its
    // slope, not from its box. The stem ends on the outermost beam; a
    // sixteenth's second beam lies just inside it, toward the head.
    const crossings = shapes
      .filter((b) => b.x0 <= h.stemX! + 0.3 && b.x1 >= h.stemX! - 0.3 && b.x1 - b.x0 > 0.8 * sp && b.y1 - b.y0 < 6 * sp)
      .map((b) => beamAt(b.points, h.stemX!))
      .filter((c): c is [number, number] => c !== null && c[1] - c[0] < 1.2 * sp)
      .filter(([top, bot]) => (h.dir === 1
        ? bot >= h.tip! - 0.3 * sp && top <= h.tip! + 2.8 * sp
        : top <= h.tip! + 0.3 * sp && bot >= h.tip! - 2.8 * sp));
    const levels = new Set(crossings.map(([top, bot]) => Math.round(((top + bot) / 2 - h.tip!) / (0.75 * sp))));
    return Math.min(4, levels.size);
  };

  // Rests.
  const rests = sorted.filter((g) => REST[g.cp] !== undefined).map((g) => {
    const dots = sorted.filter((d) => d.cp === DOT && d.x > g.x && d.x < g.x + 2.5 * sp && near(d.y, g.y, 1.5 * sp)).length;
    return { x: g.x, y: g.y, value: REST[g.cp] * (dots ? 1.5 : 1) };
  });

  // A long stem can cross the whole staff; a line a notehead hangs from is a stem, not a barline.
  const barsHere = bars.filter((x) => !heads.some((h) => h.stemX !== null && near(h.stemX, x, 0.3)));

  return { clef, key, signsEnd, clefs, keysAlong, time, changes, bars: barsHere, heads, rests, strokesAtTip };
}

/** The last of a list, kept left to right, that stands at or before x. */
function lastAt<T extends { x: number }>(list: T[], x: number): T {
  return list.reduce((a, c) => (c.x <= x ? c : a));
}

interface Clef { step: number; octave: number; pos: number }
interface Meter { beats: number; beatType: number }

/**
 * Where a beam (a filled four-cornered shape) crosses the line x: its top and
 * bottom there, from its left and right ends. Null if x is outside it.
 */
export function beamAt(points: [number, number][], x: number): [number, number] | null {
  if (points.length < 3) return null;
  const xs = points.map((p) => p[0]);
  const left = Math.min(...xs);
  const right = Math.max(...xs);
  if (x < left - 0.3 || x > right + 0.3 || right - left < 0.5) return null;
  const end = (edge: number) => {
    const ys = points.filter((p) => Math.abs(p[0] - edge) < 0.6).map((p) => p[1]);
    return ys.length ? [Math.min(...ys), Math.max(...ys)] : null;
  };
  const l = end(left);
  const r = end(right);
  if (!l || !r) return null;
  const t = (x - left) / (right - left);
  return [l[0] + (r[0] - l[0]) * t, l[1] + (r[1] - l[1]) * t];
}

/** A staff position as a step of the scale, counted from C0: the same line or space gives the same step. */
function stepOf(pos: number, clef: Clef): number {
  return clef.octave * 7 + clef.step + (pos - clef.pos);
}

/** A head's pitch, from its place on the staff, the clef, the key and the bar's accidentals so far. */
function pitchOf(pos: number, clef: Clef, key: number, carried: Map<number, number>, explicit: number | null): number {
  const diatonic = stepOf(pos, clef);
  const octave = Math.floor(diatonic / 7);
  const step = ((diatonic % 7) + 7) % 7;
  let alter = 0;
  if (key > 0 && SHARP_ORDER.slice(0, key).includes(step)) alter = 1;
  if (key < 0 && FLAT_ORDER.slice(0, -key).includes(step)) alter = -1;
  if (carried.has(diatonic)) alter = carried.get(diatonic)!;
  if (explicit !== null) { alter = explicit; carried.set(diatonic, explicit); }
  return 12 * (octave + 1) + STEP_PC[step] + alter;
}

/**
 * Grace notes, and the cue notes some parts carry, are printed small and take
 * no time of their own; they are left out, with their small sharps, dots and
 * flags. Small means under 85% of the page's usual notehead.
 */
function withoutGraceNotes(ink: PageInk): PageInk {
  const sizes = new Map<number, number>();
  for (const g of ink.glyphs) {
    if (HEAD[g.cp] === undefined) continue;
    const k = Math.round(g.size * 10);
    sizes.set(k, (sizes.get(k) ?? 0) + 1);
  }
  if (!sizes.size) return ink;
  const usual = [...sizes.entries()].sort((a, b) => b[1] - a[1])[0][0] / 10;
  const small = (g: Glyph) => g.size < 0.85 * usual
    && (HEAD[g.cp] !== undefined || ACCIDENTAL[g.cp] !== undefined || FLAG[g.cp] !== undefined || g.cp === DOT);
  return { ...ink, glyphs: ink.glyphs.filter((g) => !small(g)) };
}

// ---- THE WHOLE SCORE ---------------------------------------------------------

export interface PdfReadReport {
  pages: number;
  systems: number;
  staves: number;
  notes: number;
  /** Bars whose notes did not add up to the time signature: a sign something was missed. */
  unevenBars: number;
}

/**
 * Where everything read stands on the printed pages, in page points: what lets
 * the room follow the music on the page itself (lib/music/sheet-map.ts).
 */
export interface PdfPlaces {
  pages: { width: number; height: number }[];
  systems: {
    page: number; x0: number; x1: number; top: number; bottom: number;
    /** The strip of the page that is this system's own, words and all: cut where nothing is printed. */
    from: number; to: number;
    /** Where its clefs and key signatures end, and for each staff, down to `y`, the place after which its own no longer hold. */
    signsEnd: number; signs: { y: number; to: number }[];
    /** Where each bar begins: at its barline. */
    cuts: { at: number; x: number }[];
  }[];
  /** Each moment something is played or rested, on its system. */
  places: { at: number; x: number; sys: number }[];
  /** Each note's head, and when it starts and stops sounding. */
  spots: { at: number; to: number; midi: number; x: number; y: number; sp: number; page: number }[];
}

/**
 * The strip of the page a system can be cut out in: from the widest clear band
 * above it to the widest below, so that no words, stem or slur are cut through.
 */
function stripOf(staves: Staff[], ink: PageInk, systems: { staves: Staff[]; ink: PageInk }[]): { from: number; to: number } {
  const sp = staves[0].sp;
  const top = staves[0].top;
  const bottom = staves[staves.length - 1].bottom;
  const others = systems.filter((s) => s.ink === ink && s.staves !== staves);
  const above = Math.max(top - 14 * sp, 0, ...others.map((s) => s.staves[s.staves.length - 1].bottom).filter((y) => y < top));
  const below = Math.min(bottom + 16 * sp, ink.height, ...others.map((s) => s.staves[0].top).filter((y) => y > bottom));
  const clear = (from: number, to: number) => {
    const used: [number, number][] = [[-Infinity, from], [to, Infinity]];
    for (const g of ink.glyphs) if (g.y > from - sp && g.y < to + sp) used.push([g.y - 1.1 * sp, g.y + 1.1 * sp]);
    for (const w of ink.words) if (w.y > from - w.size && w.y < to + w.size) used.push([w.y - 0.85 * w.size, w.y + 0.3 * w.size]);
    for (const s of ink.strokes) if (Math.max(s.y1, s.y2) > from && Math.min(s.y1, s.y2) < to) used.push([Math.min(s.y1, s.y2), Math.max(s.y1, s.y2)]);
    used.sort((a, b) => a[0] - b[0]);
    let end = -Infinity;
    let best = -Infinity;
    let at = (from + to) / 2;
    for (const [a, b] of used) {
      if (end > -Infinity && a - end > best) { best = a - end; at = (a + end) / 2; }
      end = Math.max(end, b);
    }
    return Math.min(to, Math.max(from, at));
  };
  return { from: clear(above, top), to: clear(bottom, below) };
}

/** Read a score from a PDF's ink. Throws PdfScoreError with a sentence a person can act on. */
/**
 * A page built to be slow must not hold the whole app still, calls and all: a
 * reading that takes this long is given up. The longest real score tried took
 * under two seconds.
 */
const READ_MS = 12_000;
let giveUpAt = Infinity;
function stillTime() {
  if (performance.now() > giveUpAt) throw new PdfScoreError('This PDF is too tangled for the room to read as notes on this device.');
}

interface PdfRead { score: Score; report: PdfReadReport; places: PdfPlaces }

export function readPdfScore(input: PageInk[], fallbackTitle = 'Untitled piece'): PdfRead {
  giveUpAt = performance.now() + READ_MS;
  try { return readAll(input, fallbackTitle); } finally { giveUpAt = Infinity; }
}

function readAll(input: PageInk[], fallbackTitle: string): PdfRead {
  const pages = input.map(withoutGraceNotes);
  const allGlyphs = pages.reduce((n, p) => n + p.glyphs.length, 0);
  if (!allGlyphs) {
    if (pages.some((p, i) => findStaves(p.strokes, i).length)) throw new PdfScoreError('This PDF has staves, but its notes are printed in a way this reader does not know yet. It can be kept as pages to read from.');
    throw new PdfScoreError('This PDF has no music characters in it: it is probably a scan or a photo. Pieces reads the PDFs that notation programs export.');
  }
  const heads = pages.reduce((n, p) => n + p.glyphs.filter((g) => HEAD[g.cp] !== undefined).length, 0);
  if (!heads) {
    throw new PdfScoreError('No notes were found in this PDF. Its music font may be one this reader does not know yet.');
  }

  // Systems, in reading order, across the pages.
  const systems: { staves: Staff[]; ink: PageInk }[] = [];
  const barlines = new Map<PageInk, Set<Stroke>>();
  // Each symbol belongs to the one staff it is nearest: a choir's staves sit
  // close, and a tenor's low note must not be read on the alto's staff too.
  const owner = new Map<Glyph, Staff>();
  pages.forEach((ink, page) => {
    const staves = findStaves(ink.strokes, page);
    barlines.set(ink, barlinesOf(ink.strokes, staves));
    const ledgers = ink.strokes.filter((s) => near(s.y1, s.y2, 0.3) && Math.abs(s.x2 - s.x1) < 12);
    const outside = (g: Glyph, st: Staff) => (g.y < st.top ? st.top - g.y : g.y > st.bottom ? g.y - st.bottom : 0);
    // A note a space or more outside its staff hangs from ledger lines that
    // lead back to it; the first one sits a space beyond the staff's edge.
    const ledgerTo = (g: Glyph, st: Staff) => {
      const y = g.y < st.top ? st.top - st.sp : st.bottom + st.sp;
      const w = headWidth(st.sp);
      return ledgers.some((l) => near(l.y1, y, 0.2 * st.sp) && Math.min(l.x1, l.x2) <= g.x + 0.5 * w && Math.max(l.x1, l.x2) >= g.x + 0.5 * w);
    };
    const reach = (g: Glyph) => (g.on !== undefined ? staves.filter((st) => near((st.top + st.bottom) / 2, g.on!, 0.5 * st.sp)) : staves)
      .filter((st) => g.x >= st.x0 - 4 * st.sp && g.x <= st.x1 + 2 * st.sp)
      .sort((a, b) => outside(g, a) - outside(g, b));
    // The far end of the stem a flag hangs on, where its note is: the flag of a
    // note with a long stem can be nearer to the next staff than to its own.
    const upright = (flats.get(ink) ?? flatten(ink)).upright;
    const flagStem = (g: Glyph) => {
      const sp = staves[0].sp;
      let lo = 0;
      for (let hi = upright.length; lo < hi;) { const m = (lo + hi) >> 1; if (upright[m].x1 < g.x - 0.5 * sp) lo = m + 1; else hi = m; }
      let best: { x: number; y: number } | undefined;
      let off = 1.2 * sp;
      for (; lo < upright.length && upright[lo].x1 <= g.x + 0.5 * sp; lo++) {
        const s = upright[lo];
        const [a, b] = [Math.min(s.y1, s.y2), Math.max(s.y1, s.y2)];
        if (b - a < 1.8 * sp || b - a > 14 * sp) continue;
        if (Math.abs(a - g.y) < off) { off = Math.abs(a - g.y); best = { x: s.x1, y: b }; }
        if (Math.abs(b - g.y) < off) { off = Math.abs(b - g.y); best = { x: s.x1, y: a }; }
      }
      return best;
    };
    // Every note, and those the ledger lines gave to a farther staff than the nearest.
    const heads: Glyph[] = [];
    const moved: Glyph[] = [];
    for (const g of ink.glyphs) {
      if (HEAD[g.cp] === undefined) continue;
      stillTime();
      const list = reach(g);
      const best = list.find((st) => outside(g, st) < 0.9 * st.sp || ledgerTo(g, st)) ?? list[0];
      if (!best) continue;
      owner.set(g, best);
      heads.push(g);
      if (best !== list[0]) moved.push(g);
    }
    for (const g of ink.glyphs) {
      if (owner.has(g)) continue;
      stillTime();
      const list = reach(g);
      if (!list.length) continue;
      const sp = list[0].sp;
      const w = headWidth(sp);
      // An accidental or a dot goes with the note right beside it, which can
      // be on the farther staff: a dot sits half a space above its note. A
      // flag, further off, follows only a note the ledger lines moved.
      const flagged = FLAG[g.cp] !== undefined ? flagStem(g) : undefined;
      const head = ACCIDENTAL[g.cp] !== undefined
        ? heads.find((h) => near(h.y, g.y, 0.3 * sp) && h.x > g.x && h.x - g.x < 2.6 * sp)
        : g.cp === DOT
          ? heads.find((h) => near(h.y, g.y, 0.6 * sp) && g.x > h.x + 0.9 * w && g.x < h.x + w + 1.6 * sp)
          : FLAG[g.cp] !== undefined
            ? (flagged && heads.find((h) => near(h.y, flagged.y, 0.8 * sp) && (near(h.x + w, flagged.x, 0.35 * sp) || near(h.x, flagged.x, 0.35 * sp))))
              ?? moved.find((h) => g.x >= h.x - 0.5 * sp && g.x <= h.x + w + 0.5 * sp && Math.abs(h.y - g.y) >= 1.5 * sp && Math.abs(h.y - g.y) <= 5 * sp)
            : undefined;
      owner.set(g, head ? owner.get(head)! : list[0]);
    }
    for (const sys of systemsOf(staves, ink.strokes)) systems.push({ staves: sys, ink });
  });
  const glyphsOf = (st: Staff, ink: PageInk) => ink.glyphs.filter((g) => owner.get(g) === st);
  if (!systems.length) throw new PdfScoreError('No staves were found in this PDF.');
  const partCount = Math.max(...systems.map((s) => s.staves.length));

  // Names: the words left of the first system's staves.
  const first = systems[0];
  // The first line that has every part on it says how many there are and in
  // what order; what is printed beside its staves names them.
  const full = systems.find((s) => s.staves.length === partCount)!;
  const known: Set<string>[] = full.staves.map((st) => new Set([labelOf(st, full.ink)].filter(Boolean)));
  const names = full.staves.map((st, i) => {
    const early = systems[0] === full ? '' : first.staves.map((f) => labelOf(f, first.ink)).find((n) => n && labelOf(st, full.ink) && sameLabel(n, labelOf(st, full.ink)));
    return early || labelOf(st, full.ink) || `Part ${i + 1}`;
  });

  // Title: the largest words near the top of the first page.
  const top = [...pages[0].words].filter((t) => t.y < (first.staves[0]?.top ?? pages[0].height)).sort((a, b) => b.size - a.size);
  const title = top[0]?.text.trim() || fallbackTitle;

  const lines = new Map<string, ScoreLine>();
  const marks: ScoreMark[] = [];
  const bars: number[] = [];
  /** The key printed at the start, which the explanation names. */
  let firstKey: number | null = null;
  let time: Score['time'] | undefined;
  /** The time signature in force now; `time` keeps the first. */
  let meter: Meter | undefined;
  let tempo = 0;
  const clefs: (Clef | null)[] = Array(partCount).fill(null);
  // Each staff keeps its own key signature: old sources sometimes give the
  // parts different ones, and transposing instruments always do.
  const keys: number[] = Array(partCount).fill(0);
  let at = 0; // where the current system starts, in quarters
  const places: PdfPlaces = { pages: pages.map((p) => ({ width: p.width, height: p.height })), systems: [], places: [], spots: [] };
  let notes = 0;
  let uneven = 0;
  const openTies = new Map<string, ScoreNote>();
  /** Where each note is printed, so that a tie can lengthen it there too. */
  const spotOf = new Map<ScoreNote, PdfPlaces['spots'][number]>();

  for (const { staves, ink } of systems) {
    stillTime();
    const page = pages.indexOf(ink);
    const sys = places.systems.length;
    places.systems.push({
      page, x0: staves[0].x0, x1: staves[0].x1, top: staves[0].top, bottom: staves[staves.length - 1].bottom,
      ...stripOf(staves, ink, systems), signsEnd: 0, signs: [], cuts: [],
    });
    // Which part each staff is: a part that rests for a whole line is often
    // left off it, so the staves that are there are matched to their parts.
    const labels = staves.map((st) => labelOf(st, ink));
    const partOf = matchParts(labels, staves.map((st) => clefSeen(st, glyphsOf(st, ink))), known, clefs);
    partOf.forEach((p, i) => { if (labels[i]) known[p].add(labels[i]); });
    // Each staff's events, then bars lined up across the system.
    const read = staves.map((st, i) => readStaff(st, glyphsOf(st, ink), ink.strokes, ink.shapes, clefs[partOf[i]], keys[partOf[i]], barlines.get(ink)));
    if (read.some((r) => !r)) throw new PdfScoreError('A staff without a clef was found; this reader needs the clef at the start of every staff.');
    const r0 = read[0]!;
    places.systems[sys].signsEnd = Math.max(...read.map((r) => r!.signsEnd));
    places.systems[sys].signs = read.map((r, i) => ({
      y: staves[i + 1] ? (staves[i].bottom + staves[i + 1].top) / 2 : places.systems[sys].to,
      to: Math.min(Infinity, r!.clefs[1]?.x ?? Infinity, r!.keysAlong[1]?.x ?? Infinity),
    }));
    const octaves = octaveLines(ink, staves, flats.get(ink) ?? flatten(ink));
    if (firstKey === null) firstKey = r0.key;
    if (r0.time && !time) time = r0.time;
    if (r0.time) meter = r0.time;
    read.forEach((r, i) => { clefs[partOf[i]] = r!.clefs[r!.clefs.length - 1].clef; keys[partOf[i]] = r!.keysAlong[r!.keysAlong.length - 1].key; });

    // Bar boundaries for the whole system: the barlines most of its staves
    // agree on, so one stray line on one staff cannot split a bar.
    // The last barline is often at the staff's very end; a sliver after it is not a bar.
    const sp0 = staves[0].sp;
    const agreed = r0.bars.filter((x) => read.filter((r) => r!.bars.some((y) => near(x, y, sp0))).length * 2 > read.length);
    for (const r of read.slice(1)) {
      for (const x of r!.bars) {
        if (agreed.some((y) => near(x, y, sp0))) continue;
        if (read.filter((q) => q!.bars.some((y) => near(x, y, sp0))).length * 2 > read.length) agreed.push(x);
      }
    }
    // A new time signature starts a bar where it stands, even where no
    // barline was printed before it.
    for (const c of r0.changes) agreed.push(c.x - 0.5);
    agreed.sort((a, b) => a - b);
    const edges = [staves[0].x0, ...agreed, staves[0].x1].filter((x, i, all) => i === 0 || x - all[i - 1] > 1.5 * sp0);
    // Each staff's voices, bar by bar.
    const perStaff = read.map((r, si) => {
      const staff = staves[si];
      const evs: Event[] = [];
      const twoVoices = hasTwoVoices(r!.heads, staff.sp);
      // Heads on one stem are one chord.
      const groups = new Map<string, Head[]>();
      for (const h of r!.heads) {
        const id = h.stemX !== null ? `s${Math.round(h.stemX * 2)}:${h.dir}` : `w${Math.round(h.x)}`;
        const list = groups.get(id) ?? [];
        list.push(h);
        groups.set(id, list);
      }
      for (const all of groups.values()) {
        const pressed = all.filter((k) => !k.diamond);
        const hs = pressed.length ? pressed : all;
        const h = hs[0];
        const base = h.value === 1 ? 1 / 2 ** r!.strokesAtTip(h) : h.value;
        // Two notes a step apart stand either side of the stem, and share the dot right of them both.
        const dots = Math.max(...hs.map((k) => k.dots));
        const length = base * (dots === 2 ? 1.75 : dots === 1 ? 1.5 : 1);
        evs.push({ x: Math.min(...hs.map((k) => k.x)), heads: hs, length, rest: false, voice: twoVoices && h.dir === -1 ? 2 : 1 });
      }
      const mid = (staff.top + staff.bottom) / 2;
      for (const rest of r!.rests) evs.push({ x: rest.x, y: rest.y, heads: [], length: rest.value, rest: true, voice: twoVoices && rest.y > mid ? 2 : 1 });
      return { evs, twoVoices };
    });

    for (let b = 0; b + 1 < edges.length; b++) {
      const from = edges[b];
      const to = edges[b + 1];
      const change = r0.changes.find((c) => c.x >= from - 0.5 && c.x < to - 0.5);
      if (change) meter = change.time;
      const barLen = meter ? (meter.beats * 4) / meter.beatType : 4;
      const inBar: BarVoice[] = [];
      perStaff.forEach(({ evs, twoVoices }, si) => {
        const all = evs.filter((e) => e.x >= from - 0.5 && e.x < to - 0.5).sort((a, c) => a.x - c.x);
        inBar.push(...voicesOf(all, si, twoVoices, staves[si], barLen));
      });
      // Every part writes something in every bar, if only a rest; a gap
      // with nothing in it (the warning of a new time after a line's last
      // barline) is not a bar.
      if (!inBar.length) continue;
      const last = systems[systems.length - 1].staves === staves && b + 2 >= edges.length;
      // A bar may be begun on one line and finished on the next.
      const broken = b === 0 || b + 2 >= edges.length;
      const { length, sure } = timeTheBar(inBar, meter ? barLen : 0, tupletMarks(staves, ink, from, to), sp0, bars.length === 0 || last, broken);
      if (!sure) uneven++;
      if (bars.length < 4000) { bars.push(at); places.systems[sys].cuts.push({ at, x: from }); }
      for (const { si, voice, evs: led, more } of inBar) {
        for (const e of more ?? []) e.start = e.beside!.start;
        const evs = more ? [...led, ...more].sort((a, c) => a.start! - c.start!) : led;
        const { sp } = staves[si];
        const carried = new Map<number, number>();
        const lineId = `P${partOf[si] + 1}/${voice}`;
        for (const e of evs) {
          const t = at + e.start!;
          const len = e.length;
          const half = headWidth(sp) / 2;
          if (places.places.length < 40_000) places.places.push({ at: t, x: e.x + half, sys });
          if (!e.rest) {
            if (!lines.has(lineId)) lines.set(lineId, { id: lineId, name: names[partOf[si]] ?? `Part ${partOf[si] + 1}`, notes: [] });
            for (const h of e.heads) {
              // A tie joins two notes on the same line or space. The second
              // keeps the first one's pitch: across a barline its sharp or
              // natural is not printed again.
              const clef = lastAt(read[si]!.clefs, h.x).clef;
              const key = lastAt(read[si]!.keysAlong, h.x).key;
              const step = stepOf(h.pos, clef);
              const lift = octaves.reduce((n, o) => (o.si === si && h.x >= o.x0 - sp && h.x <= o.x1 ? n + o.by : n), 0);
              const tieKey = `${lineId}/${step}`;
              const held = openTies.get(tieKey);
              // An E flat curved to an E natural is a slur: a tie never changes the note.
              const other = h.alter !== null && held !== undefined && pitchOf(h.pos, clef, key, new Map(), h.alter) + lift !== held.midi;
              if (held && !other && Math.abs(held.start + held.length - t) < 1e-6) {
                if (h.alter !== null) carried.set(step, h.alter);
                h.midi = held.midi;
                held.length += len;
                const lit = spotOf.get(held);
                if (lit) lit.to = t + len;
                openTies.delete(tieKey);
                if (tiedOn(h, ink, staves[si])) openTies.set(tieKey, held);
                continue;
              }
              const midi = pitchOf(h.pos, clef, key, carried, h.alter) + lift;
              h.midi = midi;
              const note: ScoreNote = { start: t, length: len, midi };
              lines.get(lineId)!.notes.push(note);
              if (++notes > 40_000) throw new PdfScoreError('This PDF has more notes than the room can play on a phone.');
              places.spots.push({ at: t, to: t + len, midi, x: h.x + half, y: h.y, sp, page });
              spotOf.set(note, places.spots[places.spots.length - 1]);
              if (tiedOn(h, ink, staves[si])) openTies.set(tieKey, note);
            }
          }
          e.start = t;
        }
      }
      at += length;
    }

    // Words under each staff, to the note above them; loudness and tempo.
    staves.forEach((st, si) => {
      const events = perStaff[si].evs.filter((e) => !e.rest && e.start !== undefined && e.voice === 1);
      lyricsFor(st, ink.words, ink.strokes, staves[si + 1] ?? null, events, lines.get(`P${partOf[si] + 1}/1`) ?? null);
      const second = perStaff[si].evs.filter((e) => !e.rest && e.start !== undefined && e.voice === 2);
      if (second.length) lyricsFor(st, ink.words, ink.strokes, staves[si + 1] ?? null, second, lines.get(`P${partOf[si] + 1}/2`) ?? null, 1.5);
      for (const m of marksFor(st, ink, events, si === 0)) {
        if (!marks.some((k) => Math.abs(k.at - m.at) < 1e-6 && k.text === m.text) && marks.length < 600) marks.push(m);
      }
    });
    // Usually over the top staff; some programs put it over another.
    if (!tempo) tempo = staves.reduce((t, st) => t || tempoOn(st, ink), 0);
  }

  // A line made of two voices on one staff is named for both.
  for (const line of lines.values()) {
    const [part, voice] = line.id.split('/');
    if (lines.has(`${part}/2`)) line.name = `${line.name} · voice ${voice}`;
  }
  // In the order they are printed: parts from the top, the upper voice first.
  const place = (l: ScoreLine) => { const [part, voice] = l.id.slice(1).split('/').map(Number); return part * 10 + voice; };
  const found = [...lines.values()].filter((l) => l.notes.length).sort((a, b) => place(a) - place(b));
  if (!found.length) throw new PdfScoreError('No notes could be read from this PDF.');
  for (const l of found) l.notes.sort((a, b) => a.start - b.start || b.midi - a.midi);
  marks.sort((a, b) => a.at - b.at);
  const score: Score = {
    title,
    tempo: tempo || 90,
    lines: found,
    length: at,
    key: { fifths: firstKey ?? 0 },
    ...(time ? { time } : {}),
    bars,
    ...(marks.length ? { marks } : {}),
  };
  places.places.sort((a, b) => a.at - b.at || a.x - b.x);
  return { score, places, report: { pages: pages.length, systems: systems.length, staves: systems.reduce((n, s) => n + s.staves.length, 0), notes, unevenBars: uneven } };
}

// ---- THE BARS' TIME ----------------------------------------------------------

/** One voice's notes and rests in one bar, left to right. */
interface BarVoice { si: number; voice: 1 | 2; evs: Event[]; more?: Event[] }

const EPS = 1e-6;
const sumOf = (evs: Event[]) => evs.reduce((t, e) => t + e.length, 0);

/**
 * Notes printed all but on top of each other, on stems that point the same
 * way, start together: a third voice, moved aside to be seen. Only the
 * shortest leads on to the next note, so the others are kept beside it.
 */
function apart(v: BarVoice, sp: number): BarVoice {
  const evs: Event[] = [];
  const more: Event[] = [];
  for (const e of v.evs) {
    const last = evs[evs.length - 1];
    if (!last || last.rest || e.rest || e.x - last.x > 0.95 * sp) { evs.push(e); continue; }
    if (e.length < last.length) {
      evs[evs.length - 1] = e;
      for (const m of more) if (m.beside === last) m.beside = e;
      last.beside = e;
      more.push(last);
    } else {
      e.beside = last;
      more.push(e);
    }
  }
  return more.length ? { ...v, evs, more } : v;
}

/** One staff's bar as one voice or two, judged in this bar and not for the whole line. */
function voicesOf(all: Event[], si: number, usual: boolean, staff: Staff, barLen: number): BarVoice[] {
  if (!all.length) return [];
  const { sp } = staff;
  const sung = all.filter((e) => !e.rest);
  const dir = (e: Event) => e.heads[0].dir;
  const together = all.some((a, i) => all.slice(i + 1).some((b) => near(a.x, b.x, 1.3 * sp) && a.heads !== b.heads));
  const both = sung.some((a) => dir(a) === 1 && sung.some((b) => dir(b) === -1 && near(a.x, b.x, 1.5 * sp)));
  const mid = (staff.top + staff.bottom) / 2;
  const way = (e: Event) => (e.rest ? (e.y! > mid ? 2 : 1) : dir(e) === -1 ? 2 : 1);
  // Stems both ways, one after the other, that fill the bar are one voice.
  // Where they overfill it, and the stems up or the stems down alone fill it
  // exactly, they are two, even in a piece that is mostly one. Where nothing
  // sounds together and the bar is not even full, dividing it says nothing.
  const full = (n: number) => Math.abs(n - barLen) < EPS;
  const split = !full(sumOf(all)) && sumOf(all) > barLen
    && [1, 2].every((voice) => { const own = all.filter((e) => way(e) === voice); return own.length > 0 && full(sumOf(own)); });
  if (!both && !split && !(usual && (together || sumOf(all) > barLen + EPS))) {
    all.forEach((e) => { e.voice = 1; });
    return [apart({ si, voice: 1, evs: all }, sp)];
  }
  for (const e of all) e.voice = way(e);
  // A rest straight over or under a note is the other voice's.
  const clear = (e: Event, voice: 1 | 2) => !all.some((o) => o !== e && o.voice === voice && near(o.x, e.x, 1.1 * sp));
  for (const e of all) {
    const other = e.voice === 1 ? 2 : 1;
    if (e.rest && sung.some((o) => o.voice === e.voice && near(o.x, e.x, 1.1 * sp)) && clear(e, other)) e.voice = other;
  }
  const parts = ([1, 2] as const).map((voice) => ({ si, voice, evs: all.filter((e) => e.voice === voice) })).filter((v) => v.evs.length).map((v) => apart(v, sp));
  if (parts.length < 2) return parts;
  // One rest printed for the two of them is heard in both.
  return parts.map((v, i) => {
    const short = barLen - sumOf(v.evs);
    if (short <= EPS) return v;
    const theirs = parts[1 - i].evs.filter((e) => e.rest && !v.evs.some((o) => near(o.x, e.x, 1.3 * sp))).slice(0, 8);
    for (let pick = 2 ** theirs.length - 1; pick > 0; pick--) {
      const shared = theirs.filter((_, k) => pick & (1 << k));
      if (Math.abs(sumOf(shared) - short) < EPS) return { ...v, evs: [...v.evs, ...shared.map((e) => ({ ...e }))].sort((a, b) => a.x - b.x) };
    }
    // In a bar begun on one line and finished on the next, it brings the two level.
    if (theirs.length && Math.abs(sumOf(v.evs) + sumOf(theirs) - sumOf(parts[1 - i].evs)) < EPS) return { ...v, evs: [...v.evs, ...theirs.map((e) => ({ ...e }))].sort((a, b) => a.x - b.x) };
    return v;
  });
}

/** The small figures over or under groups of notes in this bar (3 for a triplet), by staff. */
function tupletMarks(staves: Staff[], ink: PageInk, from: number, to: number): { n: number; x: number; si: number }[] {
  const out: { n: number; x: number; si: number }[] = [];
  const add = (n: number, x: number, y: number) => {
    if (!TUPLET[n] || x < from || x > to) return;
    let si = -1;
    let best = Infinity;
    staves.forEach((st, i) => {
      const d = y < st.top ? st.top - y : y > st.bottom ? y - st.bottom : 0;
      if (d < best && d < 9 * st.sp) { best = d; si = i; }
    });
    if (si >= 0) out.push({ n, x, si });
  };
  for (const g of ink.glyphs) if (g.cp >= 0xe880 && g.cp <= 0xe889) add(g.cp - 0xe880, g.x, g.y);
  for (const w of ink.words) if (/^[3-9]$/.test(w.text)) add(Number(w.text), w.x + w.width / 2, w.y);
  return out;
}

/** How many ordinary notes a group of n takes the time of. */
const TUPLET: Record<number, number> = { 3: 2, 5: 4, 6: 4, 7: 4, 9: 8 };

/**
 * Shorten the notes under each figure, but only in a voice that is too long
 * for its bar: a 3 over a voice that already adds up is a fingering.
 */
function withTuplets(evs: Event[], target: number, marks: { n: number; x: number }[], sp: number): void {
  const done = new Set<Event>();
  const shorten = (run: Event[], n: number) => run.forEach((e) => { e.length *= TUPLET[n] / n; done.add(e); });
  for (const mark of marks) {
    if (sumOf(evs) <= target + EPS) return;
    let best: Event[] | null = null;
    let off = Infinity;
    for (let i = 0; i < evs.length; i++) {
      let total = 0;
      let least = Infinity;
      for (let j = i; j < evs.length && !done.has(evs[j]); j++) {
        total += evs[j].length;
        least = Math.min(least, evs[j].length);
        const unit = total / mark.n;
        // A group is n of one plain note's length, however it is written.
        if (j === i || !Number.isInteger(Math.log2(unit)) || least > unit * 2) continue;
        const d = Math.abs((evs[i].x + evs[j].x) / 2 + 0.6 * sp - mark.x);
        if (d < off - 0.01) { off = d; best = evs.slice(i, j + 1); }
      }
    }
    if (best && off < 3.5 * sp) shorten(best, mark.n);
  }
  // Later triplets of a run are often left unmarked: three alike in a row,
  // as many groups as the bar is too long by, and no other way to choose.
  const over = sumOf(evs) - target;
  if (over <= EPS) return;
  const groups: Event[][] = [];
  for (let i = 0; i + 2 < evs.length;) {
    const g = evs.slice(i, i + 3);
    if (g.every((e) => !done.has(e) && !e.rest && e.length <= 1 && Math.abs(e.length - g[0].length) < EPS)) { groups.push(g); i += 3; } else i++;
  }
  for (const unit of new Set(groups.map((g) => g[0].length))) {
    const same = groups.filter((g) => g[0].length === unit);
    if (Math.abs(same.length * unit - over) < EPS) { same.forEach((g) => shorten(g, 3)); return; }
  }
}

/**
 * When each note of a bar starts, and how long the bar is. A bar is as long as
 * its time signature says unless most voices agree it is not (an opening
 * bar, old music barred freely), so one misread note stays in its own bar
 * instead of moving everything after it. A voice that does not add up takes
 * its times from the notes printed straight above and below it.
 */
function timeTheBar(voices: BarVoice[], barLen: number, marks: { n: number; x: number; si: number }[], sp: number, edge: boolean, broken: boolean): { length: number; sure: boolean } {
  const whole = (v: BarVoice) => v.evs.length === 1 && v.evs[0].rest && v.evs[0].length === 4;
  const sung = voices.filter((v) => !whole(v));
  if (barLen) {
    for (const v of sung) withTuplets(v.evs, barLen, marks.filter((m) => m.si === v.si).sort((a, b) => a.x - b.x), sp);
  }
  const sums = sung.map((v) => sumOf(v.evs));
  const votes = (n: number) => sums.filter((s) => Math.abs(s - n) < EPS).length;
  let length = barLen || Math.max(4 * Number(!sums.length), ...sums);
  if (barLen && sums.length && !votes(barLen)) {
    const top = sums.reduce((a, s) => (votes(s) > votes(a) || (votes(s) === votes(a) && s > a) ? s : a));
    const most = votes(top) >= 2 && votes(top) * 2 > sums.length;
    // Old music prints two bars' worth between barlines: everybody who sings is twice as long.
    const double = votes(top) === sums.length && Math.abs(top - 2 * barLen) < EPS;
    // The first bar of a line, or its last, is short when nobody has more to sing.
    const longest = Math.max(...sums);
    const part = broken && longest < barLen && votes(longest) >= 2;
    if (part) length = longest;
    else if (most || double || (edge && top < barLen)) length = top;
  }
  // Two whole rests side by side are a rest of that length, in a bar that long.
  const rests = voices.filter((v) => v.evs.length > 1 && v.evs.every((e) => e.rest && e.length === 4)).map((v) => sumOf(v.evs));
  if (rests.length) length = Math.max(length, ...rests);
  // Where the voices that add up put each place across the bar.
  const ruler: { x: number; t: number }[] = [];
  for (const v of voices) {
    let t = 0;
    for (const e of v.evs) { e.start = t; t += e.length; }
    if (whole(v)) { v.evs[0].length = length; continue; }
    if (Math.abs(t - length) < EPS) ruler.push(...v.evs.map((e) => ({ x: e.x, t: e.start! })));
  }
  ruler.sort((a, b) => a.x - b.x);
  for (const v of voices) {
    if (Math.abs(sumOf(v.evs) - length) < EPS) continue;
    let t = 0;
    for (const e of v.evs) {
      const at = ruler.reduce<{ x: number; t: number } | null>((a, r) => (Math.abs(r.x - e.x) < Math.min(0.9 * sp, a ? Math.abs(a.x - e.x) : Infinity) ? r : a), null);
      const after = ruler.find((r) => r.x > e.x + 0.9 * sp);
      const before = ruler.filter((r) => r.x < e.x - 0.9 * sp).pop();
      e.start = at ? at.t : Math.max(before ? before.t : 0, Math.min(t, after ? after.t : length));
      e.start = Math.min(e.start, Math.max(0, length - 0.125));
      t = e.start + e.length;
    }
  }
  return { length, sure: !sums.length || votes(length) > 0 };
}

// ---- AN OCTAVE HIGHER, OR LOWER ----------------------------------------------

const OCTAVE_SIGN: Record<number, 0 | 1 | -1> = { 0xe510: 0, 0xe511: 1, 0xe512: -1, 0xe513: -1, 0xe51c: -1 };

/** A page's level lines and its upright ones, left to right, sorted once. */
type Flat = { level: Stroke[]; upright: Stroke[] };
const flats = new WeakMap<PageInk, Flat>();
function flatten(ink: PageInk): Flat {
  const flat = {
    level: ink.strokes.filter((s) => near(s.y1, s.y2, 0.3)).sort((a, b) => Math.min(a.x1, a.x2) - Math.min(b.x1, b.x2)),
    upright: ink.strokes.filter((s) => near(s.x1, s.x2, 0.3)).sort((a, b) => a.x1 - b.x1),
  };
  flats.set(ink, flat);
  return flat;
}

/**
 * The "8" or "8va" and the line that runs from it: the notes under the line
 * sound an octave higher than written, over it an octave lower.
 */
function octaveLines(ink: PageInk, staves: Staff[], { level: levels, upright }: Flat): { si: number; x0: number; x1: number; by: number }[] {
  const signs = ink.glyphs.filter((g) => OCTAVE_SIGN[g.cp] !== undefined).map((g) => ({ x: g.x, y: g.y, way: OCTAVE_SIGN[g.cp] as number }));
  for (const w of ink.words) {
    const said = w.text.trim().match(/^\(?8(va|vb|ba)\b/i);
    if (said) signs.push({ x: w.x, y: w.y, way: /^va$/i.test(said[1]) ? 1 : -1 });
    // Some programs print the bare figure; only a line running from it makes it more than a number.
    else if (w.text === '8') signs.push({ x: w.x, y: w.y, way: 0 });
  }
  // No page of music has this many; a page made to be slow does.
  if (signs.length > 200) throw new PdfScoreError('This PDF is too tangled for the room to read as notes on this device.');
  return signs.flatMap(({ x, y, way }) => {
    stillTime();
    const gap = (st: Staff) => (y < st.top ? st.top - y : y > st.bottom ? y - st.bottom : 0);
    const sp = staves[0].sp;
    const fits = staves.map((st, i) => ({ st, i })).filter(({ st }) => gap(st) > 0 && gap(st) < 10 * sp && (way ? (way > 0) === y < st.top : true));
    if (!fits.length) return [];
    // Its line: level with it, in one stroke or in dashes.
    let x1 = x;
    let level = y;
    for (const s of levels) {
      if (!near(s.y1, y, 1.5 * sp) || Math.max(s.x1, s.x2) <= x) continue;
      if (staves.some((st) => s.y1 > st.top - 0.3 && s.y1 < st.bottom + 0.3)) continue;
      if (Math.min(s.x1, s.x2) - x1 > 4 * sp || (x1 > x && !near(s.y1, level, 0.4))) continue;
      x1 = Math.max(x1, s.x1, s.x2);
      level = s.y1;
    }
    if (x1 - x < 2 * sp) return [];
    // The first hook ends it: a high note's ledger line can lie level with it, just beyond.
    const hook = upright.find((s) => s.x1 > x + sp && s.x1 <= x1 + 0.6 * sp && Math.abs(s.y1 - s.y2) < 4 * sp && (near(s.y1, level, 0.4) || near(s.y2, level, 0.4)));
    if (hook) x1 = hook.x1;
    const down = hook ? (hook.y1 + hook.y2) / 2 > level : null;
    // The nearest; about as near to two, the one the hook points at. (Some
    // programs draw the hook the other way, so it is only asked then.)
    const nearest = Math.min(...fits.map((f) => gap(f.st)));
    const close = fits.filter((f) => gap(f.st) <= 1.6 * nearest + 0.5 * sp);
    const to = close.find((f) => down === y < f.st.top) ?? close.reduce((a, c) => (gap(c.st) < gap(a.st) ? c : a));
    return [{ si: to.i, x0: x, x1, by: 12 * (way || (y < to.st.top ? 1 : -1)) }];
  });
}

// ---- WHICH PART A STAFF IS ---------------------------------------------------

/** The words printed left of a staff: "Soprano", or "S." on later lines. */
function labelOf(st: Staff, ink: PageInk): string {
  return ink.words
    .filter((t) => t.x + t.width <= st.x0 + 1 && t.y >= st.top - 2 * st.sp && t.y <= st.bottom + 3 * st.sp)
    .map((t) => t.text).join(' ').trim();
}

/** "Vln. I" is "Violin I": every letter of the shorter, in order, from the same start. */
function sameLabel(a: string, b: string): boolean {
  const tidy = (t: string) => t.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
  let [short, long] = [tidy(a), tidy(b)];
  if (!short || !long) return false;
  if (short.length > long.length) [short, long] = [long, short];
  if (short[0] !== long[0]) return false;
  let i = 0;
  for (const c of long) if (c === short[i]) i++;
  return i === short.length;
}

/** The clef a staff opens with, as its step and octave, or null. */
function clefSeen(st: Staff, glyphs: Glyph[]): Clef | null {
  const g = glyphs.filter((k) => CLEF[k.cp] && k.x < st.x0 + 6 * st.sp).sort((a, b) => a.x - b.x)[0];
  return g ? { ...CLEF[g.cp], pos: 0 } : null;
}

/**
 * The part each staff of a line belongs to, in order. Every part there: one to
 * one. Fewer: the way of leaving parts out that agrees best with the names
 * beside the staves and with the clefs the parts had.
 */
function matchParts(labels: string[], seen: (Clef | null)[], known: Set<string>[], clefs: (Clef | null)[]): number[] {
  const n = labels.length;
  const m = known.length;
  if (n === m) return labels.map((_, i) => i);
  const fit = (i: number, p: number) => {
    let score = 0;
    if (labels[i]) score += [...known[p]].some((k) => k === labels[i]) ? 6 : [...known[p]].some((k) => sameLabel(k, labels[i])) ? 4 : -3;
    const [a, b] = [seen[i], clefs[p]];
    if (a && b) score += a.step === b.step && a.octave === b.octave ? 2 : -2;
    return score;
  };
  // best[i][p]: staves from i on, given parts from p on.
  const best = Array.from({ length: n + 1 }, () => Array<number>(m + 1).fill(-Infinity));
  best[n].fill(0);
  for (let i = n - 1; i >= 0; i--) {
    for (let p = m - 1; p >= 0; p--) best[i][p] = Math.max(best[i][p + 1], fit(i, p) + best[i + 1][p + 1]);
  }
  const out: number[] = [];
  for (let i = 0, p = 0; i < n; p++) {
    if (best[i][p] === best[i][p + 1]) continue;
    out.push(p);
    i++;
  }
  return out;
}

/** Two voices share a staff when stems go both ways at the same moment. */
export function hasTwoVoices(heads: Head[], sp: number): boolean {
  const up = heads.filter((h) => h.dir === 1);
  const down = heads.filter((h) => h.dir === -1);
  if (!up.length || !down.length) return false;
  const together = up.filter((u) => down.some((d) => near(d.x, u.x, 1.6 * sp))).length;
  return together >= Math.max(2, 0.3 * Math.min(up.length, down.length));
}

/** A tie leaves this head: a curve starting just right of it, at its height, flat. */
function tiedOn(h: Head, ink: PageInk, staff: Staff): boolean {
  const sp = staff.sp;
  return ink.curves.some((c) => {
    const left = Math.min(c.x1, c.x2);
    const flatEnough = Math.abs(c.y1 - c.y2) < 0.6 * sp && c.bottom - c.top < 2 * sp;
    return flatEnough && left > h.x && left < h.x + headWidth(sp) + 1.2 * sp && near(c.y1, h.y, 1.4 * sp) && Math.abs(c.x2 - c.x1) > sp;
  });
}

/**
 * The first verse: the top row of words under a staff, each to the note above
 * it. Two voices on one staff usually share one row of words; the second
 * voice takes only the syllables printed right under its own notes (reach).
 */
function lyricsFor(staff: Staff, words: Words[], strokes: Stroke[], next: Staff | null, events: Event[], line: ScoreLine | null, reach = 4) {
  if (!line || !events.length) return;
  const sp = staff.sp;
  const below = words.filter((w) => w.y > staff.bottom + 1.5 * sp && w.y < (next ? next.top - 0.5 * sp : staff.bottom + 9 * sp) && w.x >= staff.x0 && w.x <= staff.x1 && !/^[=♩]/.test(w.text));
  if (!below.length) return;
  const row = Math.min(...below.map((w) => w.y));
  const verse = below.filter((w) => near(w.y, row, 0.6 * sp)).sort((a, b) => a.x - b.x);
  // Runs that hold two syllables ("Praise the") are split on spaces, the width shared out.
  const syllables: { text: string; x0: number; x1: number }[] = [];
  for (const w of verse) {
    const parts = w.text.split(/\s+/).filter(Boolean);
    const each = w.width / Math.max(1, w.text.length);
    let x = w.x;
    for (const p of parts) {
      const at = w.text.indexOf(p, Math.round((x - w.x) / Math.max(each, 0.01)));
      const x0 = w.x + Math.max(0, at) * each;
      syllables.push({ text: p, x0, x1: x0 + p.length * each });
      x = x0 + p.length * each;
    }
  }
  const dashes = strokes.filter((s) => near(s.y1, s.y2, 0.3) && Math.abs(s.x2 - s.x1) < 3 * sp && s.y1 > row - sp && s.y1 < row + 0.3 * sp);
  for (let i = 0; i < syllables.length; i++) {
    const s = syllables[i];
    const centre = (s.x0 + s.x1) / 2;
    const e = events.reduce((best, ev) => (Math.abs(ev.x + headWidth(sp) / 2 - centre) < Math.abs(best.x + headWidth(sp) / 2 - centre) ? ev : best));
    if (Math.abs(e.x + headWidth(sp) / 2 - centre) > reach * sp) continue;
    const note = line.notes.find((n) => Math.abs(n.start - (e.start ?? -1)) < 1e-6 && n.midi === Math.max(...e.heads.map((h) => h.midi ?? 0)));
    if (!note || note.lyric) continue;
    const nextSyl = syllables[i + 1];
    const joined = /-$/.test(s.text) || (nextSyl && dashes.some((d) => Math.min(d.x1, d.x2) >= s.x1 - 0.5 && Math.max(d.x1, d.x2) <= nextSyl.x0 + 0.5));
    note.lyric = s.text.replace(/-$/, '').slice(0, 80);
    if (joined) note.joins = true;
  }
}

/** Loud and soft under a staff, and tempo words over the top staff, at the note they stand by. */
function marksFor(staff: Staff, ink: PageInk, events: Event[], topStaff: boolean): ScoreMark[] {
  const sp = staff.sp;
  const out: ScoreMark[] = [];
  const timeAt = (x: number) => {
    if (!events.length) return 0;
    const e = events.reduce((best, ev) => (Math.abs(ev.x - x) < Math.abs(best.x - x) ? ev : best));
    return e.start ?? 0;
  };
  // Dynamics: letters of the dynamics font, in a row, below the staff.
  const letters = ink.glyphs
    .filter((g) => (DYNAMIC_LETTER[g.cp] || DYNAMIC_WORD[g.cp]) && g.y > staff.bottom && g.y < staff.bottom + 7 * sp && g.x >= staff.x0 && g.x <= staff.x1)
    .sort((a, b) => a.x - b.x);
  let word = '';
  let startX = 0;
  let lastX = -Infinity;
  const flush = () => { if (word) out.push({ at: timeAt(startX), kind: 'dynamic', text: word }); word = ''; };
  for (const g of letters) {
    if (DYNAMIC_WORD[g.cp]) { flush(); out.push({ at: timeAt(g.x), kind: 'dynamic', text: DYNAMIC_WORD[g.cp] }); continue; }
    if (g.x - lastX > g.size * 0.9) { flush(); startX = g.x; }
    word += DYNAMIC_LETTER[g.cp];
    lastX = g.x;
  }
  flush();
  if (topStaff) {
    for (const w of ink.words) {
      if (w.y >= staff.top || w.y < staff.top - 8 * sp || w.x < staff.x0 - 2 || w.x > staff.x1) continue;
      const text = w.text.trim();
      if (!text || /^=/.test(text)) continue;
      if (/^(cresc|dim|decresc)/i.test(text)) out.push({ at: timeAt(w.x), kind: 'hairpin', text: /^cresc/i.test(text) ? 'cresc.' : 'dim.' });
      else out.push({ at: timeAt(w.x), kind: TEMPO_WORDS.test(text) ? 'tempo' : 'words', text: text.slice(0, 80) });
    }
  }
  // Hairpins: two lines from one point, opening or closing, below the staff.
  const slants = ink.strokes.filter((s) => !near(s.y1, s.y2, 0.05) && !near(s.x1, s.x2, 0.3) && Math.abs(s.x2 - s.x1) > 2 * sp && Math.min(s.y1, s.y2) > staff.bottom + 0.5 * sp && Math.max(s.y1, s.y2) < staff.bottom + 7 * sp && Math.min(s.x1, s.x2) >= staff.x0);
  const seen = new Set<Stroke>();
  for (const a of slants) {
    if (seen.has(a)) continue;
    const pair = slants.find((b) => b !== a && !seen.has(b) && (near(Math.min(a.x1, a.x2), Math.min(b.x1, b.x2), 1) && near(Math.max(a.x1, a.x2), Math.max(b.x1, b.x2), 1)));
    if (!pair) continue;
    seen.add(a); seen.add(pair);
    const left = Math.min(a.x1, a.x2);
    const ya = a.x1 < a.x2 ? a.y1 : a.y2;
    const yb = pair.x1 < pair.x2 ? pair.y1 : pair.y2;
    out.push({ at: timeAt(left), kind: 'hairpin', text: Math.abs(ya - yb) < 0.5 ? 'cresc.' : 'dim.' });
  }
  return out;
}

/** The metronome mark over the first staff: its note, then "= 72". */
function tempoOn(staff: Staff, ink: PageInk): number {
  const sp = staff.sp;
  const note = ink.glyphs.find((g) => (METRONOME[g.cp] !== undefined || g.cp === DOTTED_METRONOME) && g.y < staff.top && g.y > staff.top - 10 * sp);
  if (!note) return 0;
  const after = ink.words
    .filter((w) => near(w.y, note.y, sp) && w.x > note.x && w.x < note.x + 12 * sp)
    .sort((a, b) => a.x - b.x)
    .map((w) => w.text)
    .join(' ');
  const n = Number(after.match(/=\s*(\d{2,3})/)?.[1]);
  if (!(n > 0)) return 0;
  const dotted = ink.glyphs.some((g) => g.cp === 0xecb7 || (g.cp === DOT && near(g.y, note.y, sp) && g.x > note.x && g.x < note.x + 2 * sp));
  const unit = (METRONOME[note.cp] ?? 1) * (dotted ? 1.5 : 1);
  return Math.max(30, Math.min(240, Math.round(n * unit)));
}
