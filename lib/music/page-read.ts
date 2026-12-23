// Reading the notes on a picture of a page: a scan, or a photo made flat by
// lib/music/page-scan.ts. The answer is the same kind of ink a PDF gives
// (lib/music/pdf-ink.ts), so lib/music/pdf-score.ts turns it into notes with
// the rules it already has. Nothing leaves the phone.
//
// HOW.
// 1. `findPageStaves` looks for five dark lines the same distance apart, and
//    follows them across the page, so a page that is a little crooked or
//    curled is still followed.
// 2. Each staff is cut out as a strip, straightened, ten pixels to a space.
// 3. A small network marks the middle of every symbol in the strip
//    (lib/music/page-net.ts). It was taught on made-up music
//    (docs/MUSIC-RESEARCH.md says how), and runs as ordinary arithmetic: no
//    WebAssembly, no code from strings, no server.
// 4. `inkOf` puts what it marked back together as heads, stems and bars.
//
// THE PICTURE IS UNTRUSTED, like the PDF: its size, its staves and its marks
// are capped, so a hostile picture can be refused but never hang the room.

import { HEIGHT, SPACE, runNet, type Mark, type Net } from '@/lib/music/page-net';
import type { Glyph, PageInk, Stroke } from '@/lib/music/pdf-ink';

/** A page as darkness: 0 is paper, 255 is ink. */
export interface PagePicture { width: number; height: number; dark: Uint8Array }

export const PAGE_LIMITS = {
  /** Larger pictures are made smaller before they get here. */
  pixels: 16_000_000,
  staves: 40,
  marks: 6000,
  /** A dense page takes seconds. One that takes minutes was made to. */
  ms: 240_000,
} as const;

export interface PageStaff {
  /** The distance between two lines, in picture pixels. */
  sp: number;
  /** Where the staff starts and ends. */
  x0: number;
  x1: number;
  /** The height of its middle line every `STEP` pixels from the picture's left edge. */
  mid: Float32Array;
  step: number;
}

/** Ink against the light around it, whatever the lighting: a scan's grey paper and a photo's shadow both go to 0. */
export function darkness(grey: Uint8ClampedArray | Uint8Array, width: number, height: number): PagePicture {
  const r = Math.max(8, Math.round(width / 40));
  const sum = new Float64Array((width + 1) * (height + 1));
  for (let y = 0; y < height; y++) {
    let row = 0;
    for (let x = 0; x < width; x++) {
      row += grey[y * width + x];
      sum[(y + 1) * (width + 1) + x + 1] = sum[y * (width + 1) + x + 1] + row;
    }
  }
  const dark = new Uint8Array(width * height);
  // How dark this page's ink is, so that a faded print reads like a fresh one.
  const count = new Uint32Array(256);
  for (let y = 0; y < height; y++) {
    const y0 = Math.max(0, y - r);
    const y1 = Math.min(height, y + r + 1);
    for (let x = 0; x < width; x++) {
      const x0 = Math.max(0, x - r);
      const x1 = Math.min(width, x + r + 1);
      const mean = (sum[y1 * (width + 1) + x1] - sum[y0 * (width + 1) + x1] - sum[y1 * (width + 1) + x0] + sum[y0 * (width + 1) + x0]) / ((x1 - x0) * (y1 - y0));
      // The paper is lighter than the average, which has ink in it.
      const level = Math.max(0, Math.min(255, (1.02 - grey[y * width + x] / Math.max(1, Math.min(255, mean * 1.06))) * 255));
      dark[y * width + x] = level;
      count[level | 0]++;
    }
  }
  let left = width * height * 0.02;
  let full = 255;
  while (full > 60 && (left -= count[full]) > 0) full--;
  if (full < 235) for (let i = 0; i < dark.length; i++) dark[i] = Math.min(255, (dark[i] * 235) / full);
  return { width, height, dark };
}

/** Darkness averaged along the lines, column by column: a stem or a letter fades, a line stays. Kept under 150, so black shapes weigh no more than lines. */
function alongLines({ width, height, dark }: PagePicture, at: number[], reach: number): Float32Array {
  const flat = new Float32Array(at.length * height);
  for (let y = 0; y < height; y++) {
    const row = y * width;
    let run = 0;
    let a = 0;
    let b = 0;
    for (let c = 0; c < at.length; c++) {
      const to = Math.min(width, at[c] + reach + 1);
      const from = Math.max(0, at[c] - reach);
      while (b < to) run += dark[row + b++];
      while (a < from) run -= dark[row + a++];
      flat[c * height + y] = Math.min(150, run / (to - from));
    }
  }
  return flat;
}

/** How much five lines `d` apart around `p` look like a staff: the lines dark, one of them perhaps worn, the spaces lighter. */
function likeStaff(flat: Float32Array, p: number, d: number): number {
  const at = (k: number) => flat[p + Math.round(k * d)];
  const l0 = at(-2), l1 = at(-1), l2 = flat[p], l3 = at(1), l4 = at(2);
  const least = Math.min(l0, l1, l2, l3, l4);
  const sum = l0 + l1 + l2 + l3 + l4;
  const most = Math.max(l0, l1, l2, l3, l4);
  const gaps = (at(-2.5) + at(-1.5) + at(-0.5) + at(0.5) + at(1.5) + at(2.5)) / 6;
  return 0.5 * least + 0.5 * ((sum - most - least) / 3) - gaps;
}

/**
 * Where notes hang on ledger lines, or a line is worn, four lines of a staff
 * and something beside it look like five. Along the whole staff they do not:
 * a real line is there nearly everywhere. How many lines up or down the five
 * that are there the most lie from the ones that were followed.
 */
function whichFive(flat: Float32Array, height: number, ys: Float32Array, from: number, to: number, d: number): number {
  const there = new Float64Array(9);
  for (let c = from; c <= to; c++) {
    for (let k = -4; k <= 4; k++) {
      const y = Math.round(ys[c] + k * d);
      const h = Math.round(d / 2);
      if (y - h < 0 || y + h >= height) continue;
      const q = c * height + y;
      const line = Math.max(flat[q - 1], flat[q], flat[q + 1]) - (flat[q - h] + flat[q + h]) / 2;
      there[k + 4] += Math.max(0, Math.min(40, line));
    }
  }
  let best = 2;
  const five = (a: number) => there[a] + there[a + 1] + there[a + 2] + there[a + 3] + there[a + 4];
  for (const a of [1, 3, 0, 4]) if (five(a) > five(best) * 1.02) best = a;
  return best - 2;
}

/** How far above the flicker of the paper a height has to stand. At 4 every tuning photo is measured right; at 0 one was read as staves eight times too large. */
const GRAIN = 4;

/** The usual distance from one staff line to the next: the one that finds the most staff on the page. Null: no staves. */
export function lineDistance(p: PagePicture): number | null {
  const { width, height } = p;
  const at = Array.from({ length: 28 }, (_, i) => Math.round((width * (i + 1)) / 29));
  const flat = alongLines(p, at, Math.max(8, Math.round(width / 90)));
  const least = Math.max(4.5, width / 400);
  const most = Math.min(70, width / 18, height / 8);
  // How much the paper itself flickers. In the grain of a dim photo, chance
  // heights look a little like a staff; on a page that is mostly empty there
  // were enough of them to outvote the music. A staff stands well clear.
  const flicker = new Uint32Array(256);
  let looked = 0;
  for (let q = 3; q < flat.length - 3; q += 5) { flicker[Math.min(255, Math.round(Math.abs(flat[q] - (flat[q - 3] + flat[q + 3]) / 2) * 4))]++; looked++; }
  let grain = 0;
  for (let n = 0; n < looked / 2; grain++) n += flicker[grain];
  const clear = Math.max(12, (grain / 4) * GRAIN);
  const found = (d: number) => {
    const reach = Math.ceil(2.6 * d) + 1;
    let total = 0;
    for (let c = 0; c < at.length; c++) {
      let best = 0;
      let last = -99;
      for (let y = reach; y < height - reach; y++) {
        const q = c * height + y;
        if (flat[q] < 12) continue;
        const s = likeStaff(flat, q, d);
        if (s < clear) continue;
        // One staff counts once: its best height.
        if (y - last > 3 * d) { total += best; best = 0; }
        if (s > best) { best = s; last = y; }
      }
      total += best;
    }
    return total * d ** 0.5;
  };
  let best = 0;
  let is = 0;
  for (let d = least; d < most; d *= 1.025) { const n = found(d); if (n > best) { best = n; is = d; } }
  for (const k of [0.985, 0.993, 1.007, 1.015]) { const n = found(is * k); if (n > best) { best = n; is *= k; } }
  return best > 20 * at.length * 0.5 * is ** 0.5 ? is : null;
}

/** The same picture at another size, each new pixel the average of the old ones it covers. */
export function resize({ width, height, dark }: PagePicture, scale: number): PagePicture {
  const w = Math.max(1, Math.round(width * scale));
  const h = Math.max(1, Math.round(height * scale));
  const out = new Uint8Array(w * h);
  if (scale >= 1) {
    for (let y = 0; y < h; y++) {
      const v = Math.min(height - 1.001, Math.max(0, (y + 0.5) / scale - 0.5));
      const y0 = v | 0;
      const fy = v - y0;
      const under = y0 + 1 < height ? width : 0;
      for (let x = 0; x < w; x++) {
        const u = Math.min(width - 1.001, Math.max(0, (x + 0.5) / scale - 0.5));
        const x0 = u | 0;
        const fx = u - x0;
        const i = y0 * width + x0;
        out[y * w + x] = (dark[i] * (1 - fx) + dark[i + 1] * fx) * (1 - fy) + (dark[i + under] * (1 - fx) + dark[i + under + 1] * fx) * fy;
      }
    }
    return { width: w, height: h, dark: out };
  }
  // Smaller: across first, then down, each a weighted average.
  const mid = new Float32Array(w * height);
  const spread = (n: number, m: number) => Array.from({ length: m }, (_, i) => {
    const a = (i * n) / m;
    const b = ((i + 1) * n) / m;
    const from = Math.floor(a);
    const to = Math.min(n, Math.ceil(b));
    return { from, weights: Array.from({ length: to - from }, (_u, k) => (Math.min(b, from + k + 1) - Math.max(a, from + k)) / (b - a)) };
  });
  const across = spread(width, w);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < w; x++) {
      const { from, weights } = across[x];
      let s = 0;
      for (let k = 0; k < weights.length; k++) s += dark[y * width + from + k] * weights[k];
      mid[y * w + x] = s;
    }
  }
  spread(height, h).forEach(({ from, weights }, y) => {
    for (let x = 0; x < w; x++) {
      let s = 0;
      for (let k = 0; k < weights.length; k++) s += mid[(from + k) * w + x] * weights[k];
      out[y * w + x] = s;
    }
  });
  return { width: w, height: h, dark: out };
}

/** Every staff of a page whose lines are about `sp` apart, from the top down. */
export function findPageStaves({ width, height, dark }: PagePicture, sp: number): PageStaff[] {
  const step = Math.max(2, Math.round(sp / 2));
  const cols = Math.floor(width / step);
  const flat = alongLines({ width, height, dark }, Array.from({ length: cols }, (_, c) => c * step + (step >> 1)), Math.round(sp * 2.6));
  const scales = [0.94, 0.97, 1, 1.03, 1.06];
  const score = new Float32Array(cols * height);
  const which = new Uint8Array(cols * height);
  const reach = Math.ceil(2.6 * sp * 1.06) + 1;
  for (let c = 0; c < cols; c++) {
    for (let y = reach; y < height - reach; y++) {
      const p = c * height + y;
      if (flat[p] < 12) continue;
      scales.forEach((k, si) => {
        const s = likeStaff(flat, p, sp * k);
        if (s > score[p]) { score[p] = s; which[p] = si; }
      });
    }
  }
  // How strong this page's staves are: a faint copy is judged as a faint copy.
  const strongest: number[] = [];
  for (let c = 0; c < cols; c += 3) {
    let top = 0;
    for (let y = 0; y < height; y++) if (score[c * height + y] > top) top = score[c * height + y];
    strongest.push(top);
  }
  strongest.sort((a, b) => a - b);
  const usual = strongest[Math.floor(strongest.length * 0.6)] ?? 0;
  if (usual < 12) return [];
  // The strongest place starts a staff; it is followed both ways, and what it
  // covers is taken. Again until nothing strong is left.
  interface Trace { ys: Float32Array; from: number; to: number; k: number; total: number }
  const taken = new Uint8Array(cols * height);
  const traces: Trace[] = [];
  const seeds: { c: number; y: number; s: number }[] = [];
  for (let c = 2; c < cols; c += 5) {
    for (let y = 1; y < height - 1; y++) {
      const s = score[c * height + y];
      if (s > 0.3 * usual && s >= score[c * height + y - 1] && s > score[c * height + y + 1]) seeds.push({ c, y, s });
    }
  }
  seeds.sort((a, b) => b.s - a.s);
  const slack = Math.max(1, Math.round(sp * 0.12));
  for (const seed of seeds) {
    if (traces.length >= PAGE_LIMITS.staves * 2) break;
    if (taken[seed.c * height + seed.y]) continue;
    const ys = new Float32Array(cols).fill(NaN);
    ys[seed.c] = seed.y;
    let [from, to, total, ks, n] = [seed.c, seed.c, seed.s, 0, 0];
    for (const way of [1, -1]) {
      let y = seed.y;
      let slope = 0;
      let lost = 0;
      for (let c = seed.c + way; c >= 0 && c < cols; c += way) {
        const guess = y + slope;
        let best = 0;
        let to2 = guess;
        for (let q = Math.round(guess) - slack; q <= Math.round(guess) + slack; q++) {
          if (q < 0 || q >= height) continue;
          const s = score[c * height + q] - Math.abs(q - guess) * 0.04 * usual;
          if (s > best) { best = s; to2 = q; }
        }
        if (best > 0.15 * usual) {
          slope = slope * 0.9 + 0.1 * (to2 - y);
          y = to2; lost = 0; ys[c] = y;
          total += best; ks += scales[which[c * height + to2]]; n++;
          if (way > 0) to = c; else from = c;
        } else {
          y = guess;
          // A clef, a thick chord or a fold can hide the lines for a little.
          if (++lost * step > 9 * sp) break;
        }
      }
    }
    // Everything this staff covers, so that lines four to eight are not another.
    for (let c = from; c <= to; c++) {
      if (Number.isNaN(ys[c])) ys[c] = c > 0 && !Number.isNaN(ys[c - 1]) ? ys[c - 1] : seed.y;
      const a = Math.max(0, Math.round(ys[c] - 4.2 * sp));
      taken.fill(1, c * height + a, c * height + Math.min(height, Math.round(ys[c] + 4.2 * sp)));
    }
    if ((to - from) * step >= 9 * sp && total / (to - from + 1) > 0.25 * usual) {
      const k = n ? ks / n : 1;
      const off = whichFive(flat, height, ys, from, to, k * sp) * k * sp;
      if (off) for (let c = from; c <= to; c++) ys[c] += off;
      traces.push({ ys, from, to, k, total });
    }
  }
  // Pieces of one staff, found one at a time, are joined; a shorter one lying over a longer is a mistake.
  traces.sort((a, b) => b.total - a.total);
  for (let i = 0; i < traces.length; i++) {
    for (let j = i + 1; j < traces.length; j++) {
      const [a, b] = [traces[i], traces[j]];
      const c = b.from > a.to ? [a.to, b.from] : b.to < a.from ? [a.from, b.to] : null;
      if (!c) {
        const at = Math.max(a.from, b.from);
        if (Math.abs(a.ys[at] - b.ys[at]) < 5 * sp) traces.splice(j--, 1);
        continue;
      }
      if (Math.abs(a.ys[c[0]] - b.ys[c[1]]) > Math.max(0.5 * sp, Math.abs(c[0] - c[1]) * step * 0.03)) continue;
      const [lo, hi] = [Math.min(...c), Math.max(...c)];
      const ends = c[0] < c[1] ? [a.ys[lo], b.ys[hi]] : [b.ys[lo], a.ys[hi]];
      for (let q = b.from; q <= b.to; q++) a.ys[q] = b.ys[q];
      for (let q = lo; q <= hi; q++) a.ys[q] = ends[0] + ((ends[1] - ends[0]) * (q - lo)) / Math.max(1, hi - lo);
      a.from = Math.min(a.from, b.from); a.to = Math.max(a.to, b.to); a.total += b.total;
      traces.splice(j--, 1);
      j = i;
    }
  }
  const long = Math.max(0, ...traces.map((t) => t.to - t.from));
  const kept = traces.filter((t) => t.to - t.from > 0.2 * long).slice(0, PAGE_LIMITS.staves);
  return kept.map((t): PageStaff => {
    // Once more, now that its pieces are joined.
    const off = whichFive(flat, height, t.ys, t.from, t.to, t.k * sp) * t.k * sp;
    if (off) for (let c = t.from; c <= t.to; c++) t.ys[c] += off;
    // Smoothed, and carried on past both ends in a straight line.
    const n = t.to - t.from + 1;
    const r = Math.min(8, Math.floor(n / 4));
    const mid = new Float32Array(cols + 1);
    for (let c = t.from; c <= t.to; c++) {
      const q = Math.min(r, c - t.from, t.to - c);
      let s = 0;
      for (let i = c - q; i <= c + q; i++) s += t.ys[i];
      mid[c] = s / (2 * q + 1);
    }
    const span = Math.min(12, n - 1);
    const a = (mid[t.from + span] - mid[t.from]) / span;
    const b = (mid[t.to] - mid[t.to - span]) / span;
    for (let c = t.from - 1; c >= 0; c--) mid[c] = mid[c + 1] - a;
    for (let c = t.to + 1; c <= cols; c++) mid[c] = mid[c - 1] + b;
    const staff: PageStaff = { sp: sp * t.k, x0: t.from * step, x1: t.to * step + step, mid, step };
    return trimmed(staff, { width, height, dark });
  }).sort((a, b) => midAt(a, (a.x0 + a.x1) / 2) - midAt(b, (b.x0 + b.x1) / 2));
}

/** The height of a staff's middle line at x. */
export function midAt(st: PageStaff, x: number): number {
  const c = Math.max(0, Math.min(st.mid.length - 1.001, (x - (st.step >> 1)) / st.step));
  const i = c | 0;
  return st.mid[i] + (st.mid[i + 1] - st.mid[i]) * (c - i);
}

/** The exact place the five lines start and stop. */
function trimmed(st: PageStaff, { width, height, dark }: PagePicture): PageStaff {
  const lit = (x: number) => {
    if (x < 0 || x >= width) return false;
    let n = 0;
    const m = midAt(st, x);
    for (let i = -2; i <= 2; i++) {
      const y = Math.round(m + i * st.sp);
      if (y > 0 && y < height - 1 && Math.max(dark[(y - 1) * width + x], dark[y * width + x], dark[(y + 1) * width + x]) > 80) n++;
    }
    return n >= 4;
  };
  const edge = (from: number, way: 1 | -1) => {
    // Outwards while the lines go on, allowing small gaps.
    let x = Math.round(from);
    let miss = 0;
    let last = x;
    for (let i = 0; i < 6 * st.sp && miss < 0.5 * st.sp; i++, x -= way) if (lit(x)) { last = x; miss = 0; } else miss++;
    // Then inwards to where they are really there.
    x = last;
    for (let i = 0; i < 4 * st.sp; i++, x += way) {
      let run = 0;
      while (run < 0.6 * st.sp && lit(x + way * run)) run++;
      if (run >= 0.6 * st.sp) return x;
    }
    return last;
  };
  return { ...st, x0: edge(st.x0 + st.sp, 1), x1: edge(st.x1 - st.sp, -1) };
}

/** Left of the staff's start, in spaces, that each strip begins. */
const LEAD = 2;

/** A staff cut out and straightened: darkness from 0 to 1. */
export function stripOfStaff(p: PagePicture, st: PageStaff): { data: Float32Array; width: number } {
  const width = Math.max(4, Math.min(4000, Math.ceil(((st.x1 - st.x0) / st.sp + LEAD + 1.5) * SPACE / 4) * 4));
  const data = new Float32Array(width * HEIGHT);
  const k = st.sp / SPACE;
  for (let i = 0; i < width; i++) {
    const x = st.x0 + (i + 0.5) * k - LEAD * st.sp - 0.5;
    const x0 = Math.floor(x);
    if (x0 < 0 || x0 + 1 >= p.width) continue;
    const fx = x - x0;
    const m = midAt(st, x);
    for (let j = 0; j < HEIGHT; j++) {
      const y = m + (j + 0.5 - HEIGHT / 2) * k;
      const y0 = Math.floor(y);
      if (y0 < 0 || y0 + 1 >= p.height) continue;
      const fy = y - y0;
      const a = y0 * p.width + x0;
      const b = a + p.width;
      data[j * width + i] = ((p.dark[a] * (1 - fx) + p.dark[a + 1] * fx) * (1 - fy) + (p.dark[b] * (1 - fx) + p.dark[b + 1] * fx) * fy) / 255;
    }
  }
  return { data, width };
}

/** What each mark is written as in a music font, and how far left of its middle the font starts it, in spaces. */
const GLYPH: Record<string, [number, number]> = {
  black: [0xe0a4, 0.59], half: [0xe0a3, 0.59], whole: [0xe0a2, 0.85],
  G: [0xe050, 1.3], G8: [0xe052, 1.3], F: [0xe062, 1.35], C: [0xe05c, 1.35],
  rw: [0xe4e3, 0.56], rh: [0xe4e4, 0.56], rq: [0xe4e5, 0.54], r8: [0xe4e6, 0.5], r16: [0xe4e7, 0.62], r32: [0xe4e8, 0.75],
  flat: [0xe260, 0.42], natural: [0xe261, 0.33], sharp: [0xe262, 0.5], dsharp: [0xe263, 0.5], dflat: [0xe264, 0.8],
  dot: [0xe1e7, 0.2], common: [0xe08a, 0.85], cut: [0xe08b, 0.85], t3: [0xe883, 0.4],
  ...Object.fromEntries(Array.from({ length: 10 }, (_, i) => [String(i), [0xe080 + i, i === 1 ? 0.6 : 0.85]])),
};
const HEADS = new Set(['black', 'half', 'whole']);
/** Which marks cannot stand on the same spot: the surer one stays. */
const KIND = (n: string) => (HEADS.has(n) ? 'head' : /^r/.test(n) ? 'rest' : /^(flat|natural|sharp|dsharp|dflat)$/.test(n) ? 'sign' : /^(G|G8|F|C)$/.test(n) ? 'clef' : /^(\d|common|cut)$/.test(n) ? 'time' : /^up/.test(n) ? 'up' : /^dn/.test(n) ? 'dn' : n);

/** One mark on the page: in spaces along its staff and up or down from its middle line. */
interface Seen extends Mark { u: number; v: number; si: number }

/** Page units to the usual space, so that the reader's own small distances mean the same as in a PDF. */
const UNIT = 5;

export interface PageReading {
  ink: PageInk;
  staves: PageStaff[];
  /** The staves' own pixels to a page unit. */
  scale: number;
  /** How sure the network was of the heads it kept, 0 to 1. */
  sure: number;
}

/** Marks on the staves, put back together as a page's ink. */
export function inkOf(p: PagePicture, staves: PageStaff[], marks: Mark[][], systems = joinStaves(p, staves)): PageReading {
  const usual = [...staves].map((s) => s.sp).sort((a, b) => a - b)[staves.length >> 1] || 1;
  const scale = usual / UNIT;
  const ink: PageInk = { width: p.width / scale, height: p.height / scale, glyphs: [], words: [], strokes: [], shapes: [], curves: [] };
  const seen: Seen[][] = marks.map((list, si) => {
    const out: Seen[] = [];
    const cells = new Map<string, Seen[]>();
    for (const m of [...list].sort((a, b) => b.score - a.score)) {
      const s: Seen = { ...m, si, u: m.x / SPACE - LEAD, v: (m.y - HEIGHT / 2) / SPACE };
      const kind = KIND(m.name);
      const near = kind === 'clef' || kind === 'rest' ? 1 : kind === 'bar' ? 0.7 : kind === 'time' ? 0.8 : 0.45;
      const old = cells.get(kind) ?? [];
      if (old.some((o) => Math.abs(o.u - s.u) < near && Math.abs(o.v - s.v) < (kind === 'bar' ? 99 : near))) continue;
      old.push(s);
      cells.set(kind, old);
      out.push(s);
    }
    return out;
  });
  const xOf = (s: Seen) => staves[s.si].x0 + s.u * staves[s.si].sp;
  const yOf = (s: Seen) => midAt(staves[s.si], xOf(s)) + s.v * staves[s.si].sp;
  // A note between two staves is seen on both strips; it is the one's that is surer of it.
  for (let i = 0; i + 1 < staves.length; i++) {
    for (const j of [i + 1, i + 2]) {
      if (j >= staves.length) continue;
      const low = seen[i].filter((s) => s.v > 2.2);
      const high = seen[j].filter((s) => s.v < -2.2);
      const drop = new Set<Seen>();
      for (const a of low) {
        for (const b of high) {
          if (KIND(a.name) !== KIND(b.name) || Math.abs(xOf(a) - xOf(b)) > 0.5 * usual || Math.abs(yOf(a) - yOf(b)) > 0.5 * usual) continue;
          drop.add(a.score < b.score ? a : b);
        }
      }
      if (drop.size) { seen[i] = seen[i].filter((s) => !drop.has(s)); seen[j] = seen[j].filter((s) => !drop.has(s)); }
    }
  }
  // A note a space or more outside its staff hangs on a ledger line. One with
  // none is the little note of a tempo mark, or part of a letter.
  seen.forEach((list, i) => {
    seen[i] = list.filter((s) => !HEADS.has(s.name) || Math.abs(s.v) < 2.75 || onLedger(p, staves[i], xOf(s), s.v));
  });
  for (const sys of systems) { settleBars(sys, seen, xOf, usual); }
  settleClefs(systems, seen);
  settleKeys(systems, seen);
  // Straightened: each staff level, at the height of its middle.
  const levels = staves.map((st) => midAt(st, (st.x0 + st.x1) / 2) / scale);
  const starts = staves.map((st) => st.x0 / scale);
  for (const sys of systems) {
    const x = sys.map((i) => starts[i]).sort((a, b) => a - b)[sys.length >> 1];
    for (const i of sys) starts[i] = x;
    if (sys.length > 1) ink.strokes.push({ x1: x, x2: x, y1: levels[sys[0]] - 2 * UNIT, y2: levels[sys[sys.length - 1]] + 2 * UNIT, width: 0.6 });
  }
  let total = 0;
  let heads = 0;
  staves.forEach((st, si) => {
    const x0 = starts[si];
    const y0 = levels[si];
    // A cue staff is smaller than the others, and stays so.
    const sp = st.sp / scale;
    const x1 = x0 + (st.x1 - st.x0) / scale;
    const X = (u: number) => x0 + u * sp;
    const Y = (v: number) => y0 + v * sp;
    const line = (a: number, b: number, c: number, d: number): Stroke => ({ x1: a, y1: b, x2: c, y2: d, width: 0.5 });
    for (let i = -2; i <= 2; i++) ink.strokes.push(line(x0, Y(i), x1, Y(i)));
    const put = (cp: number, x: number, y: number) => { const g: Glyph = { cp, x, y, size: 4 * sp, on: y0 }; ink.glyphs.push(g); };
    const mine = seen[si];
    const notes = mine.filter((s) => HEADS.has(s.name));
    for (const h of notes) { total += h.score; heads++; }
    for (const s of mine) {
      if (s.name === 'bar') { ink.strokes.push(line(X(s.u), Y(-2), X(s.u), Y(2))); continue; }
      if (s.name === 'tie') {
        ink.curves.push({ x1: X(s.u + 0.9), y1: Y(s.v), x2: X(s.u + 3), y2: Y(s.v), top: Y(s.v), bottom: Y(s.v + 0.4) });
        continue;
      }
      const g = GLYPH[s.name];
      if (!g) continue;
      // Heads, signs and clefs sit on a line or in a space, so they are put exactly there.
      const kind = KIND(s.name);
      const v = kind === 'head' || kind === 'sign' || kind === 'clef' ? Math.round(s.v * 2) / 2 : s.v;
      // The clef that opens a line stands inside it, even where the line's own
      // start was worn and found a little late.
      put(g[0], kind === 'clef' ? Math.max(x0 + 0.2 * sp, X(s.u - g[1])) : X(s.u - g[1]), Y(v));
    }
    // Stems: from the end that was marked, along the dark line, to the notes on it.
    const tips = mine.flatMap((t) => {
      const m = t.name.match(/^(up|dn)([0-3])$/);
      if (!m) return [];
      const up = m[1] === 'up';
      const side = (h: Seen) => (up ? h.u + 0.59 : h.u - 0.59);
      const other = (h: Seen) => (up ? h.u - 0.59 : h.u + 0.59);
      const along = notes.filter((h) => h.name !== 'whole' && (up ? h.v > t.v + 0.8 : h.v < t.v - 0.8) && (Math.abs(side(h) - t.u) < 0.45 || Math.abs(other(h) - t.u) < 0.4));
      if (!along.length) return [];
      const end = stemEnd(p, st, t.u, t.v, up);
      const far = (h: Seen) => Math.abs(h.v - t.v);
      const first = along.filter((h) => Math.abs(side(h) - t.u) < 0.45).sort((x, y) => far(x) - far(y))[0] ?? [...along].sort((x, y) => far(x) - far(y))[0];
      const on = along.filter((h) => far(h) <= Math.max(far(first), Math.abs(end - t.v)) + 0.6);
      return [{ t, up, side, far, first, on, flags: Number(m[2]) }];
    });
    // Two voices singing together: a stem up and a stem down on one column of
    // notes. Close together, each stem seems to reach the other's note, so the
    // column is parted at its widest gap, the upper notes to the stem up.
    for (const a of tips) {
      if (!a.up) continue;
      const b = tips.find((o) => !o.up && o.on.some((h) => a.on.includes(h)));
      if (!b) continue;
      const all = [...new Set([...a.on, ...b.on])].sort((x, y) => x.v - y.v);
      if (all.length < 2) continue;
      let cut = 1;
      for (let i = 2; i < all.length; i++) if (all[i].v - all[i - 1].v > all[cut].v - all[cut - 1].v + 0.1) cut = i;
      a.on = all.slice(0, cut);
      b.on = all.slice(cut);
      a.first = a.on[0];
      b.first = b.on[b.on.length - 1];
    }
    for (const { t, up, side, far, first, on, flags } of tips) {
      const root = [...on].sort((x, y) => far(y) - far(x))[0] ?? first;
      const main = Math.abs(side(root) - t.u) < 0.45 ? root : first;
      const x = X(Math.abs(side(main) - t.u) < 0.45 ? side(main) : t.u);
      ink.strokes.push(line(x, Y(t.v), x, Y(Math.round(root.v * 2) / 2)));
      if (flags) put([0, up ? 0xe240 : 0xe241, up ? 0xe242 : 0xe243, up ? 0xe244 : 0xe245][flags], x, Y(t.v));
    }
  });
  return { ink, staves, scale, sure: heads ? total / heads : 0 };
}

/** Whether any ledger line between the staff and a note `v` spaces from its middle shows beside the note. */
function onLedger(p: PagePicture, st: PageStaff, x: number, v: number): boolean {
  const way = Math.sign(v);
  const at = (X: number, Y: number) => (X >= 0 && Y >= 0 && X < p.width && Y < p.height ? p.dark[Y * p.width + X] : 0);
  for (let line = 3; line <= Math.abs(v) + 0.3; line++) {
    const y = midAt(st, x) + way * line * st.sp;
    for (const side of [-1, 1]) {
      // Just outside the head, a little above and below: a line, and not a stem or a beam.
      let lit = 0;
      let looked = 0;
      for (let d = 0.66; d <= 0.86; d += 0.05) {
        const X = Math.round(x + side * d * st.sp);
        let on = 0;
        for (let k = -2; k <= 2; k++) on = Math.max(on, at(X, Math.round(y) + k));
        const off = (at(X, Math.round(y - 0.35 * st.sp)) + at(X, Math.round(y + 0.35 * st.sp))) / 2;
        looked++;
        if (on - off > 30) lit++;
      }
      if (lit > looked / 2) return true;
    }
  }
  return false;
}

/** Where a staff's clef can stand, in spaces from its start. */
const CLEF_ZONE = 4.2;
/** A mark this sure is believed; a clef less sure than this needs another reason. */
const BELIEVED = 0.35;

/**
 * The staves of a system share their bar lines, so they vote: a line only one
 * staff of many saw is a stem or a letter, and a line most of them saw is on
 * the others too, however worn it is there.
 */
function settleBars(sys: number[], seen: Seen[][], xOf: (s: Seen) => number, sp: number) {
  // The line that opens the system is not a bar line.
  for (const i of sys) seen[i] = seen[i].filter((s) => s.name !== 'bar' || s.u > 1.5);
  if (sys.length < 2) return;
  const all = sys.flatMap((i) => seen[i].filter((s) => s.name === 'bar')).sort((a, b) => xOf(a) - xOf(b));
  const groups: Seen[][] = [];
  for (const b of all) {
    const g = groups[groups.length - 1];
    if (g && xOf(b) - xOf(g[g.length - 1]) < 0.7 * sp) g.push(b);
    else groups.push([b]);
  }
  for (const g of groups) {
    const on = new Set(g.map((b) => b.si));
    const share = on.size / sys.length;
    if (share === 1) continue;
    const sure = Math.max(...g.map((b) => b.score));
    if (share < 0.34 || (share <= 0.5 && sys.length > 2) || (sys.length === 2 && sure < 0.6)) {
      for (const i of on) seen[i] = seen[i].filter((s) => !g.includes(s));
      continue;
    }
    const u = g.map((b) => b.u).sort((a, b) => a - b)[g.length >> 1];
    for (const i of sys) if (!on.has(i)) seen[i].push({ ...g[0], si: i, u, v: 0 });
  }
}

/**
 * Every line of music opens with a clef, but old print draws clefs its own
 * way. One the network was unsure of is settled by the same part's other
 * lines, its key signature and what print usually does.
 */
function settleClefs(systems: number[][], seen: Seen[][]) {
  const isClef = (s: Seen) => KIND(s.name) === 'clef';
  // Each stands on its own line, and an unsure one anywhere else is not one.
  const stands = (s: Seen) => (s.name === 'C' ? Math.abs(s.v - Math.round(s.v)) < 0.35 && Math.abs(s.v) < 1.4 : Math.abs(s.v - (s.name === 'F' ? -1 : 1)) < 0.6);
  const opens = seen.map((list) => list.filter((s) => isClef(s) && s.u < CLEF_ZONE && stands(s)).sort((a, b) => b.score - a.score)[0]);
  seen.forEach((list, i) => { seen[i] = list.filter((s) => !isClef(s) || s === opens[i] || (s.u >= CLEF_ZONE && s.score >= BELIEVED)); });
  // Not one clef or key signature on the page: too little to go on, and the reader says so.
  if (!opens.some((o) => o && o.score >= BELIEVED) && !seen.some((list) => list.some((s) => (s.name === 'flat' || s.name === 'sharp') && s.u > 2.4 && s.u < 5 && s.score > 0.6))) return;
  for (const sys of systems) {
    sys.forEach((i, row) => {
      const own = opens[i];
      if (own && own.score >= 0.6) return;
      const votes = new Map<string, number>();
      // What print usually does counts for a little: treble at the top of a system, bass at its foot.
      if (sys.length > 1 && row === 0) votes.set('G 1', 0.25);
      if (sys.length > 1 && row === sys.length - 1) votes.set('F -1', 0.25);
      // A key signature is written at the clef's own heights: its first flat is
      // on the middle line in treble and the line below in bass, its first sharp
      // on the top line and the one under it.
      const sign = seen[i].filter((s) => (s.name === 'flat' || s.name === 'sharp') && s.u > 2.4 && s.u < 5).sort((a, b) => a.u - b.u)[0];
      if (sign) {
        const top = sign.name === 'flat' ? 0 : -2;
        const says = Math.abs(sign.v - top) < 0.3 ? 'G 1' : Math.abs(sign.v - top - 1) < 0.3 ? 'F -1' : '';
        if (says) votes.set(says, (votes.get(says) ?? 0) + 0.5 * sign.score);
      }
      if (own) votes.set(`${own.name} ${Math.round(own.v)}`, (votes.get(`${own.name} ${Math.round(own.v)}`) ?? 0) + own.score);
      for (const other of systems) {
        const o = other.length === sys.length && other !== sys ? opens[other[row]] : undefined;
        if (o && o.score >= BELIEVED) votes.set(`${o.name} ${Math.round(o.v)}`, (votes.get(`${o.name} ${Math.round(o.v)}`) ?? 0) + o.score);
      }
      const top = [...votes].sort((a, b) => b[1] - a[1])[0];
      // Nobody can say: treble, as most music is.
      const [name, v] = top ? top[0].split(' ') : ['G', '1'];
      const now: Seen = { x: 0, y: 0, score: own?.score ?? 0, u: own?.u ?? 1.5, si: i, name, v: Number(v) } as Seen;
      seen[i] = [...seen[i].filter((s) => s !== own), now];
    });
  }
}

/** Where each flat and sharp of a key signature stands in treble, in the order they are written. */
const KEY_PLACES = { flat: [0, -1.5, 0.5, -1, 1, -0.5, 1.5], sharp: [-2, -0.5, -2.5, -1, 0.5, -1.5, 0] } as const;
const KEY_LOWER: Record<string, number> = { G: 0, G8: 0, F: 1, C: 0.5 };

/**
 * The staves of a system share a key, most pages keep one, and a key signature
 * is always written the same way: so many flats or sharps, each in its own
 * place. What every staff of the page saw is counted together, and a line that
 * lost one gets it back. A line two or more away from that is judged by its own
 * system, and a staff two or more away from its system is left alone: an
 * instrument that is written in a key of its own.
 */
function settleKeys(systems: number[][], seen: Seen[][]) {
  // A flat of an old print can look like a rest too: it is whichever is surer.
  seen.forEach((list, i) => {
    seen[i] = list.filter((s) => KIND(s.name) !== 'rest' || !list.some((o) => KIND(o.name) === 'sign' && Math.abs(o.u - s.u) < 0.6 && Math.abs(o.v - s.v) < 1 && o.score > s.score));
  });
  const read = seen.map((list, i) => {
    const clef = list.find((s) => KIND(s.name) === 'clef' && s.u < CLEF_ZONE);
    const firstHead = Math.min(...list.filter((s) => HEADS.has(s.name) || KIND(s.name) === 'rest' || KIND(s.name) === 'time').map((s) => s.u), 14);
    const signs = list.filter((s) => (s.name === 'flat' || s.name === 'sharp') && s.u > 2.4 && s.u < firstHead - 0.6).sort((a, b) => a.u - b.u);
    return { i, lower: clef ? KEY_LOWER[clef.name] : null, signs };
  });
  type Read = (typeof read)[number];
  const places = (kind: 'flat' | 'sharp', r: Read) => KEY_PLACES[kind].map((v, k) => (r.lower === null ? undefined
    : r.signs.find((s) => s.name === kind && Math.abs(s.v - v - r.lower!) < 0.35 && s.u > 2.4 + 0.6 * k && s.u < 5.2 + 1.35 * k)));
  const settled = (some: Read[]) => {
    const kind: 'flat' | 'sharp' = some.reduce((n, r) => n + r.signs.reduce((a, s) => a + (s.name === 'flat' ? s.score : -s.score), 0), 0) >= 0 ? 'flat' : 'sharp';
    const able = some.filter((r) => r.lower !== null).map((r) => places(kind, r));
    // One place can be worn on every line; the places after it still count.
    let count = 0;
    let best = 0;
    let sum = 0;
    for (let k = 0; k < 7 && able.length; k++) {
      sum += able.reduce((a, f) => a + (f[k]?.score ?? 0), 0) / able.length - 0.27;
      if (sum > best) { best = sum; count = k + 1; }
    }
    return { kind, count };
  };
  const page = settled(read);
  for (const sys of systems) {
    const here = sys.map((i) => read[i]).filter((r) => r.lower !== null);
    const usual = here.map((r) => r.signs.length).sort((a, b) => a - b)[here.length >> 1] ?? 0;
    const same = here.every((r) => r.signs.every((s) => s.name === page.kind || s.score < BELIEVED));
    const { kind, count } = same && Math.abs(usual - page.count) <= 1 && (usual > 0 || page.count < 2) ? page : settled(here);
    if (!count) continue;
    for (const r of here) {
      const fits = places(kind, r);
      const own = r.signs.filter((s) => s.name === kind).length;
      const last = fits.reduce((a, s, k) => (s ? k + 1 : a), 0);
      if (own > count + 1 || Math.max(own, last) < count - 1 || (!own && count > 1)) continue;
      const near = fits.slice(0, count).map((s, k) => (s ? s.u - 1.05 * k : NaN)).filter((u) => !Number.isNaN(u));
      const start = near.length ? near.reduce((a, b) => a + b, 0) / near.length : 3.5;
      // What stood there is written again, each sign exactly in its place.
      // One more after them is the first note's own, or it is nothing.
      const drop = new Set(r.signs.filter((s) => s.u < start + 1.05 * count - 0.3
        || !seen[r.i].some((h) => HEADS.has(h.name) && h.u > s.u && h.u - s.u < 2.6 && Math.abs(h.v - s.v) < 0.35)));
      const made = KEY_PLACES[kind].slice(0, count).map((v, k) => ({ ...(fits[k] ?? { x: 0, y: 0, name: kind, score: 0.3, si: r.i, u: start + 1.05 * k }), v: v + r.lower! } as Seen));
      seen[r.i] = [...seen[r.i].filter((s) => !drop.has(s)), ...made];
    }
  }
}

/** How far a stem goes on from its marked end, following the dark line. In spaces from the middle line. */
function stemEnd(p: PagePicture, st: PageStaff, u: number, v: number, up: boolean): number {
  const x = st.x0 + u * st.sp;
  const m = midAt(st, x);
  const way = up ? 1 : -1;
  const at = (y: number, dx: number) => {
    const X = Math.round(x + dx);
    const Y = Math.round(y);
    return X >= 0 && Y >= 0 && X < p.width && Y < p.height ? p.dark[Y * p.width + X] : 0;
  };
  const r = Math.max(1, Math.round(0.18 * st.sp));
  let y = m + v * st.sp;
  let last = y;
  let miss = 0;
  for (let i = 0; i < 16 * st.sp && miss < 0.35 * st.sp; i++, y += way) {
    let most = 0;
    for (let d = -r; d <= r; d++) most = Math.max(most, at(y, d));
    if (most > 90) { last = y; miss = 0; } else miss++;
  }
  return (last - m) / st.sp;
}

/** How much of the line between two staves has to be there. Measured on 29 pages in four conditions: 0.67 and up where staves are joined, 0.43 and under where they are not. */
const JOINED = 0.55;

/**
 * Staves joined at their left edge by a line are one system, and all start at
 * that line: a staff's own edge can be out by the width of a brace, or start
 * late where the print is worn. Where the line itself is worn away, the other
 * systems of the page say how many staves belong together.
 */
export function joinStaves(p: PagePicture, staves: PageStaff[]): number[][] {
  const lines = staves.slice(1).map((st, i) => (Math.abs(staves[i].x0 - st.x0) < 6 * st.sp ? openingLine(p, staves[i], st, JOINED) : null));
  const joined = lines.map((l) => l !== null);
  for (let n = 2; n <= staves.length / 2; n++) {
    if (staves.length % n) continue;
    const should = joined.map((_, i) => (i + 1) % n !== 0);
    const missing = should.filter((v, i) => v && !joined[i]).length;
    if (!missing && !joined.some((v, i) => v && !should[i])) break;
    const all = should.filter(Boolean).length;
    if (missing > Math.max(1, 0.25 * all) || missing > 0.34 * all || joined.some((v, i) => v && !should[i])) continue;
    should.forEach((v, i) => { joined[i] = v; });
    break;
  }
  const systems: number[][] = [];
  staves.forEach((st, i) => {
    if (!i || !joined[i - 1]) { systems.push([i]); return; }
    const last = systems[systems.length - 1];
    const line = lines[i - 1];
    if (line) {
      // The first staff of a pair is only moved once, by the line below it.
      if (last.length === 1) staves[i - 1].x0 = line[0];
      st.x0 = line[1];
    }
    last.push(i);
  });
  // All of a system start together: one that seems to start late, where its
  // first notes hide the lines, starts where at least two others do.
  for (const sys of systems) {
    const all = sys.map((i) => staves[i].x0).sort((a, b) => a - b);
    const sp = staves[sys[0]].sp;
    const x = all.length === 2 ? all[0] : all.find((v, k) => k + 1 < all.length && all[k + 1] - v < 0.6 * sp);
    if (x === undefined || (all.length === 2 && all[1] - all[0] > 6 * sp)) continue;
    for (const i of sys) if (staves[i].x0 - x > sp || x - staves[i].x0 > sp) staves[i].x0 = x;
  }
  return systems;
}

/** Where the line that opens a system crosses each of two staves, or null when nothing joins them. */
export function openingLine(p: PagePicture, a: PageStaff, b: PageStaff, best: number): [number, number, number] | null {
  const sp = (a.sp + b.sp) / 2;
  const left = Math.min(a.x0, b.x0);
  const right = Math.max(a.x0, b.x0);
  const from = midAt(a, a.x0) + 2.2 * a.sp;
  const rows = Math.round(midAt(b, b.x0) - 2.2 * b.sp - from);
  if (rows < 0.5 * sp) return null;
  // Followed row by row, a pixel to either side at most: paper curls, and a
  // page that leans has upright lines that lean the other way.
  const reach = Math.round(2.5 * sp);
  const x0 = Math.max(1, Math.round(left - reach));
  const n = Math.min(p.width - 2, Math.round(right + reach)) - x0 + 1;
  if (n < 1) return null;
  // Seven rows are looked at together. The grain of a photo taken indoors evens
  // out over them; a line stays. Row by row, a path through the grain alone
  // scored as well as a worn line, and two systems were read as one.
  const tall = 3;
  const wide = n + 12;
  const seen = new Float32Array(wide);
  const mean = (x: number) => seen[x - x0 + 6];
  const lit = (x: number) => {
    // Darker than what is beside it: a line, and not a shadow or a stain.
    const beside = (mean(x - 5) + mean(x + 5)) / 2;
    return Math.max(0, Math.min(1, (Math.max(mean(x - 1), mean(x), mean(x + 1)) - beside) / 70));
  };
  let sum = new Float32Array(n);
  let start = Int32Array.from({ length: n }, (_, i) => i);
  for (let r = 0; r < rows; r++) {
    const next = new Float32Array(n);
    const began = new Int32Array(n);
    const y = Math.round(from + r);
    for (let i = 0; i < wide; i++) {
      const x = Math.max(0, Math.min(p.width - 1, x0 - 6 + i));
      let all = 0;
      for (let k = -tall; k <= tall; k++) all += p.dark[Math.max(0, Math.min(p.height - 1, y + k)) * p.width + x];
      seen[i] = all / (2 * tall + 1);
    }
    for (let i = 0; i < n; i++) {
      let j = i;
      if (i > 0 && sum[i - 1] - 0.4 > sum[j]) j = i - 1;
      if (i + 1 < n && sum[i + 1] - 0.4 > sum[j] - (j === i ? 0 : 0.4)) j = i + 1;
      next[i] = sum[j] - (j === i ? 0 : 0.4) + lit(x0 + i);
      began[i] = start[j];
    }
    sum = next;
    start = began;
  }
  let at: [number, number, number] | null = null;
  for (let i = 0; i < n; i++) {
    // The surest line; of two as sure, the one nearer the staves' own edges.
    // It stands upright, or nearly: a long slant is a crease or the edge of a shadow.
    const slant = Math.max(0, Math.abs(i - start[i]) / rows - 0.07);
    const sure = sum[i] / rows - 3 * slant - 0.02 * Math.abs(x0 + (i + start[i]) / 2 - (left + right) / 2) / sp;
    if (sure > best) {
      best = sure;
      const dx = (i - start[i]) / rows;
      at = [x0 + start[i] - dx * 2.2 * a.sp, x0 + i + dx * 2.2 * b.sp, sure];
    }
  }
  return at;
}

/** Read one page's picture. `rest` is called between staves, so the screen can breathe and show how far it is. */
export async function readPage(net: Net, picture: PagePicture, rest: (done: number) => Promise<void> = async () => {}): Promise<PageReading | null> {
  if (picture.width * picture.height > PAGE_LIMITS.pixels) return null;
  const distance = lineDistance(picture);
  if (!distance) return null;
  // Twelve pixels to a space holds everything the network looks at.
  const k = 12 / distance;
  const page = k < 0.95 || k > 1.3 ? resize(picture, k) : picture;
  const staves = findPageStaves(page, k < 0.95 || k > 1.3 ? 12 : distance);
  if (!staves.length) return null;
  const systems = joinStaves(page, staves);
  const marks: Mark[][] = [];
  let all = 0;
  const until = performance.now() + PAGE_LIMITS.ms;
  for (const st of staves) {
    await rest(marks.length / staves.length);
    if (performance.now() > until) throw new Error('This page takes too long to read.');
    const { data, width } = stripOfStaff(page, st);
    const found = runNet(net, data, width);
    all += found.length;
    marks.push(all > PAGE_LIMITS.marks ? [] : found);
  }
  return inkOf(page, staves, marks, systems);
}
