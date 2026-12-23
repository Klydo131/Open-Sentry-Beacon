// The music fonts that are not SMuFL, said in SMuFL's codes, so that one
// reader (lib/music/pdf-score.ts) reads the page whichever program engraved it.
//
// The Feta fonts, later called Emmentaler, give every symbol a
// name, the same names since 2005: "noteheads.s2" is a filled notehead,
// "rests.3" an eighth rest. The PDF carries the names, so nothing is guessed.
//
// A font is only ever translated by its own name. A font this file does not
// know is left as it is: text stays text, and never becomes notes by accident.

import type { Glyph, Stroke, Words } from '@/lib/music/pdf-ink';

/** What pdf.js says about a font a page uses (with `fontExtraProperties`). */
export interface PdfFont { name?: string; differences?: unknown }

/** A character of a music font as a SMuFL code; 0 for a symbol the reader has no use for. */
export type Translate = (code: number, text: string) => number;

/** The Emmentaler names of the symbols the reader reads. */
const EMMENTALER: Record<string, number> = {
  'clefs.G': 0xe050, 'clefs.F': 0xe062, 'clefs.C': 0xe05c,
  'clefs.G_change': 0xe050, 'clefs.F_change': 0xe062, 'clefs.C_change': 0xe05c,
  'noteheads.sM1': 0xe0a0, 'noteheads.s0': 0xe0a2, 'noteheads.s1': 0xe0a3, 'noteheads.s2': 0xe0a4,
  'noteheads.s0harmonic': 0xe0d9, 'noteheads.s2harmonic': 0xe0db,
  'rests.M1': 0xe4e2, 'rests.M1o': 0xe4e2, 'rests.0': 0xe4e3, 'rests.0o': 0xe4e3, 'rests.1': 0xe4e4, 'rests.1o': 0xe4e4,
  'rests.2': 0xe4e5, 'rests.2classical': 0xe4e5, 'rests.2z': 0xe4e5,
  'rests.3': 0xe4e6, 'rests.4': 0xe4e7, 'rests.5': 0xe4e8,
  'flags.u3': 0xe240, 'flags.d3': 0xe241, 'flags.u4': 0xe242, 'flags.d4': 0xe243,
  'flags.u5': 0xe244, 'flags.d5': 0xe245, 'flags.u6': 0xe246, 'flags.d6': 0xe247,
  // Versions before 2.12 number the accidentals in quarter tones, M for minus.
  'accidentals.flat': 0xe260, 'accidentals.natural': 0xe261, 'accidentals.sharp': 0xe262,
  'accidentals.doublesharp': 0xe263, 'accidentals.flatflat': 0xe264,
  'accidentals.M2': 0xe260, 'accidentals.0': 0xe261, 'accidentals.2': 0xe262, 'accidentals.4': 0xe263, 'accidentals.M4': 0xe264,
  'dots.dot': 0xe1e7,
  'timesig.C44': 0xe08a, 'timesig.C22': 0xe08b,
};
const DIGITS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
const LETTERS: Record<string, number> = { p: 0xe520, m: 0xe521, f: 0xe522, r: 0xe523, s: 0xe524, z: 0xe525, n: 0xe526 };

/** How to read a font's characters as music, or null for a font that is not one of these. */
export function translatorFor(font: PdfFont | null | undefined): Translate | null {
  const name = (font?.name ?? '').replace(/^[A-Z]{6}\+/, '');
  if (/^(PFA)?(emmentaler|feta|aybabtu|parmesan)/i.test(name)) {
    const names = font?.differences instanceof Map ? font.differences as Map<number, string> : new Map<number, string>();
    return (code, text) => {
      const said = names.get(code) ?? text;
      const digit = DIGITS.indexOf(said);
      if (digit >= 0) return 0xe080 + digit;
      if (/^[0-9]$/.test(said)) return 0xe080 + Number(said);
      return (Object.hasOwn(EMMENTALER, said) ? EMMENTALER[said] : 0) || (Object.hasOwn(LETTERS, said) ? LETTERS[said] : 0);
    };
  }
  return null;
}

const HEADS: Record<number, number> = { 0xe0a3: 0xeca3, 0xe0a4: 0xeca5 };
const isDigit = (cp: number) => cp >= 0xe080 && cp <= 0xe089;

/** The size most of a page's noteheads are printed at. */
function usualSize(glyphs: Glyph[]): number {
  const sizes = new Map<number, number>();
  for (const g of glyphs) if (g.cp >= 0xe0a0 && g.cp <= 0xe0a4) sizes.set(Math.round(g.size * 10), (sizes.get(Math.round(g.size * 10)) ?? 0) + 1);
  return [...sizes].reduce((a, b) => (b[1] > a[1] ? b : a), [0, 0])[0] / 10;
}

/**
 * What a translated page still says differently from a SMuFL one: figures that
 * stand on their foot, an "8" printed apart from its clef, and a metronome
 * mark made of an ordinary notehead. `size` is four staff spaces.
 */
export function settle(glyphs: Glyph[], words: Words[]): Glyph[] {
  const usual = usualSize(glyphs);
  // Each goes to the one clef it stands under or over: in a choir, the tenor's
  // is as near the basses' clef as its own. How far, in font sizes: under and
  // over a G clef, under and over an F clef.
  const eights = [
    ...words.filter((w) => /^[([]?8[)\]]?$/.test(w.text)).map((w) => ({ x: w.x + w.width / 2, y: w.y })),
    ...glyphs.filter((g) => g.cp === 0xe088 && g.size < 0.85 * usual).map((g) => ({ x: g.x + 0.2 * g.size, y: g.y })),
  ].slice(0, 400);
  const signs = glyphs.filter((g) => g.cp === 0xe050 || g.cp === 0xe062).slice(0, 4000);
  const clefs = new Map<Glyph, number>();
  for (const e of eights) {
    let off = 0.35;
    let own: Glyph | null = null;
    let cp = 0;
    for (const g of signs) {
      if (e.x < g.x - 0.1 * g.size || e.x > g.x + 0.8 * g.size) continue;
      const ways: [number, number][] = g.cp === 0xe050 ? [[0.88, 0xe052], [-1.19, 0xe053]] : [[1.06, 0xe064], [-0.32, 0xe065]];
      for (const [far, code] of ways) {
        const d = Math.abs((e.y - g.y) / g.size - far);
        if (d < off) { off = d; own = g; cp = code; }
      }
    }
    if (own) clefs.set(own, cp);
  }
  const beats = words.filter((w) => /^=/.test(w.text)).slice(0, 40);
  const out: Glyph[] = [];
  for (const g of glyphs) {
    // A small figure is a fingering or a bass figure, not a time signature.
    if (isDigit(g.cp)) { if (g.size >= 0.85 * usual) out.push({ ...g, y: g.y - g.size / 4 }); continue; }
    if (clefs.has(g)) { out.push({ ...g, cp: clefs.get(g)! }); continue; }
    if (HEADS[g.cp] && beats.some((w) => w.x > g.x && w.x - g.x < 1.2 * usual && Math.abs(w.y - g.y) < 0.35 * usual)) { out.push({ ...g, cp: HEADS[g.cp] }); continue; }
    out.push(g);
  }
  return out;
}

/**
 * Some engravers draw every music symbol as a filled outline, with no font at
 * all. The outline is always the same one, so its drawing steps (M a move, L a
 * line, C a curve, Z a close) and its proportions name it. In sixths of a staff
 * space, y upwards: width, height, the left edge and the foot from the symbol's
 * own origin, then its SMuFL code. Widths count the curves' control points.
 */
const OUTLINES: Record<string, [number, number, number, number, number][]> = {
  MCC: [
    [10.62, 10.64, -1.7, -5.3, 0xe0a4], [9.6, 18.4, 0, 0, 0xe240], [9.1, 12.4, 0, 0, 0xe240],
    [9.6, 14.6, 0, 0, 0xe240], [5.6, 10, 0, 0, 0xe240],
  ],
  MCCMCC: [[11, 11.4, -1.7, -5.7, 0xe0a3]],
  MCCMCCCC: [[11.2, 8.3, 0, -4.1, 0xe0a2]],
  MLCCCC: [[2.4, 2.4, 0, -1.2, 0xe1e7]],
  MLLLZMCCMCC: [[6.12, 13.28, 0, -3.36, 0xe260]],
  MLLLLLLLLLLZMLLLZ: [[4.43, 16.85, 0, -8.35, 0xe261]],
  MLLLZMLLLZMLLLZMLLL: [[6.08, 16.88, 0, -8.38, 0xe262]],
  MCLLCCLLCCLLCCLLC: [[5.94, 5.9, 0, -2.88, 0xe263]],
  MLLLZMCCMCCZMLLLZMCCMCC: [[9.09, 13.28, 0, -3.36, 0xe264]],
  MCCCCCCCCCCCCCCCCCC: [[19.71, 44.01, 0, -15.27, 0xe050], [16.21, 36.19, 0, -13.62, 0xe050]],
  MCCCCCCZMCCZMCC: [[18.36, 22.05, 0, -14.09, 0xe062], [15.1, 18.13, 0, -11.78, 0xe062]],
  MLLLLLCCCCCCLLCCCCCCZMLLLL: [[16.97, 29.88, 0, -14.97, 0xe05c], [13.95, 24.57, 0, -12.44, 0xe05c]],
  MCCCCCCC: [[11, 14.2, 0, -7.7, 0xe08a]],
  MLLLCCLLL: [[7.2, 17.2, 0, -8.7, 0xe4e5]],
  MCCC: [[6.4, 5.5, 0, 1.5, 0xe4e6]],
  MLLLZ: [[7, 3, 0, 0, 0xe4e4], [3, 6, 0, 0, 0xe4e2]],
  MLCCCCMCLC: [[15, 11.5, 0, 1.5, 0xe4c0]],
};

/** The symbol an outline draws, or null. `foot` is its lowest edge; pages are read with y downwards. */
export function outlineOf(steps: string, box: { x0: number; y0: number; x1: number; y1: number }, start: [number, number]): Glyph | null {
  const w = box.x1 - box.x0;
  const h = box.y1 - box.y0;
  let own: [number, number, number, number, number] | null = null;
  let off = 0.035;
  for (const o of OUTLINES[steps] ?? []) {
    const d = Math.abs((w / h) / (o[0] / o[1]) - 1);
    if (d < off) { off = d; own = o; }
  }
  if (!own) return null;
  const unit = (w + h) / (own[0] + own[1]);
  // Staff lines a few points apart, whatever the page: not an arrow or a logo.
  if (unit < 0.25 || unit > 3) return null;
  if (own[4] === 0xe240) {
    // A flag begins at the stem's tip: at its own top on a stem up, at its foot on one down.
    if (start[0] > box.x0 + 0.1 * w) return null;
    return { cp: start[1] < (box.y0 + box.y1) / 2 ? 0xe240 : 0xe241, x: start[0], y: start[1], size: 24 * unit };
  }
  return { cp: own[4], x: box.x0 - own[2] * unit, y: box.y1 + own[3] * unit, size: 24 * unit };
}

/**
 * A page of drawn symbols, as a music font would have written it: flags and the
 * hooks of short rests are counted, a rest's bar is told apart by the line it
 * hangs from or sits on, and the time signature is found among the words.
 */
export function drawnMusic(drawn: Glyph[], words: Words[], strokes: Stroke[]): { glyphs: Glyph[]; words: Words[] } {
  const usual = usualSize(drawn);
  const sp = usual / 4;
  if (!sp) return { glyphs: [], words };
  // The staff lines' heights, by the space they are found in.
  const lines = new Map<number, number[]>();
  for (const s of strokes) {
    if (Math.abs(s.y1 - s.y2) > 0.05 * sp || Math.abs(s.x2 - s.x1) < 15 * sp) continue;
    const k = Math.floor(s.y1 / sp);
    const at = lines.get(k);
    if (!at) lines.set(k, [s.y1]);
    else if (at.length < 8 && !at.some((y) => Math.abs(y - s.y1) < 0.05 * sp)) at.push(s.y1);
  }
  const lineAt = (y: number, within: number) => {
    const k = Math.floor(y / sp);
    for (const j of [k - 1, k, k + 1]) for (const l of lines.get(j) ?? []) if (Math.abs(l - y) < within * sp) return true;
    return false;
  };
  const glyphs: Glyph[] = [];
  /** The flags or hooks last met in each column, and every such run by its first. */
  const runs = new Map<string, Glyph[]>();
  const runOf = new Map<Glyph, Glyph[]>();
  for (const g of drawn.slice().sort((a, b) => a.y - b.y)) {
    if (g.cp === 0xe4e4) {
      // Off the staff a rest keeps the lines' beat, so the nearest line is counted from.
      const near = nearestLine(lines, g.y, sp);
      const part = near === null ? 0 : (((near - g.y) / sp) % 1 + 1) % 1;
      glyphs.push(part > 0.25 && part < 0.75 ? { ...g, cp: 0xe4e3, y: g.y - 0.5 * sp } : g);
      continue;
    }
    if (g.cp === 0xe240 || g.cp === 0xe241 || g.cp === 0xe4e6) {
      // The next flag of a stem, or hook of a rest, is just under the last.
      const hook = g.cp === 0xe4e6;
      const unit = g.size / 24;
      const step = hook ? 6 : 5.4;
      const slip = hook ? 1.5 : 0;
      const column = Math.round((g.x + (g.y / step) * slip) / unit / 2);
      let run: Glyph[] | undefined;
      for (const c of [column - 1, column, column + 1]) {
        const r = runs.get(`${g.cp}:${c}`);
        const last = r?.[r.length - 1];
        if (last && Math.abs(g.y - last.y - step * unit) < unit && Math.abs(last.x - g.x - slip * unit) < unit) run = r;
      }
      if (run) run.push(g);
      else {
        run = [g];
        runOf.set(g, run);
        glyphs.push(g);
      }
      runs.set(`${g.cp}:${column}`, run);
      continue;
    }
    glyphs.push(g);
  }
  const out = glyphs.map((g) => {
    const run = runOf.get(g) ?? [g];
    const n = Math.min(4, run.length);
    if (n < 2) return g;
    if (g.cp === 0xe4e6) return { ...g, cp: 0xe4e5 + n };
    // A stem down has its outermost flag last.
    return { ...g, cp: g.cp + 2 * (n - 1), y: g.cp === 0xe241 ? run[run.length - 1].y : g.y };
  });
  // The time: one number over another, standing on the middle line and the bottom one.
  const numbers = new Map<number, Words[]>();
  for (const w of words) {
    if (!/^\d{1,2}$/.test(w.text) || !lineAt(w.y + sp / 6, 0.12)) continue;
    const k = Math.round(w.y / sp);
    numbers.set(k, [...(numbers.get(k) ?? []), w].slice(-64));
  }
  const used = new Set<Words>();
  for (const [k, over] of numbers) for (const top of over) {
    const under = [k + 1, k + 2, k + 3].flatMap((j) => numbers.get(j) ?? [])
      .find((w) => Math.abs(w.y - top.y - 2 * sp) < 0.1 * sp && Math.abs(w.x + w.width / 2 - top.x - top.width / 2) < 0.6 * sp);
    if (!under) continue;
    for (const w of [top, under]) {
      used.add(w);
      [...w.text].forEach((d, i) => out.push({ cp: 0xe080 + Number(d), x: w.x + (i * w.width) / w.text.length, y: w.y + 0.1 * sp, size: usual }));
    }
  }
  return { glyphs: out, words: words.filter((w) => !used.has(w)) };
}

function nearestLine(lines: Map<number, number[]>, y: number, sp: number): number | null {
  const k = Math.floor(y / sp);
  for (let j = 0; j < 12; j++) for (const c of j ? [k - j, k + j] : [k]) {
    const l = lines.get(c)?.[0];
    if (l !== undefined) return l;
  }
  return null;
}
