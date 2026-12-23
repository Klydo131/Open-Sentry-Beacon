// The small network that marks the symbols in a strip of music
// (lib/music/page-read.ts cuts the strips). Plain arithmetic on arrays: about
// 53,000 numbers, no library, no WebAssembly, no graphics card.
//
// Its shape: two steps that each halve the picture, then nine rounds that
// look a little farther each, then for every cell of four by four pixels and
// every kind of symbol, how sure it is that one stands there, and exactly
// where in the cell. The numbers are in lib/music/page-net-numbers.ts.

/** Pixels to a staff space, and the height of a strip: eight spaces either side of the middle line. */
export const SPACE = 10;
export const HEIGHT = 160;

/** A symbol the network marked: where its middle is in the strip, in pixels. */
export interface Mark { name: string; score: number; x: number; y: number }

interface Layer { w: Float32Array; b: Float32Array }
export interface Net {
  names: string[];
  first: Layer; second: Layer; head: Layer;
  rounds: { look: Layer; mix: Layer; reach: number }[];
  /** Channels after the first step, and from the second on. */
  thin: number; wide: number;
}

/** Unpack the numbers: each layer is one byte a number, with one size for each output. */
export function openNet(file: { names: string[]; thin: number; wide: number; reach: number[]; data: string }): Net {
  const raw = atob(file.data);
  const bytes = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
  const view = new DataView(bytes.buffer);
  let at = 0;
  const layer = (outs: number, each: number): Layer => {
    const w = new Float32Array(outs * each);
    const b = new Float32Array(outs);
    for (let o = 0; o < outs; o++) {
      const size = view.getFloat32(at, true);
      b[o] = view.getFloat32(at + 4, true);
      at += 8;
      for (let i = 0; i < each; i++) w[o * each + i] = view.getInt8(at++) * size;
    }
    return { w, b };
  };
  const { thin, wide, names } = file;
  const first = layer(thin, 9);
  const second = layer(wide, thin * 9);
  const rounds = file.reach.map((reach) => ({ reach, look: layer(wide, 25), mix: layer(wide, wide) }));
  const head = layer(names.length + 6, wide);
  if (at !== bytes.length) throw new Error('The page reader did not load whole.');
  return { names, thin, wide, first, second, rounds, head };
}

/** A 3 by 3 look that halves the picture. */
function halve(x: Float32Array, ins: number, w: number, h: number, { w: k, b }: Layer, outs: number): Float32Array {
  const w2 = w >> 1;
  const h2 = h >> 1;
  const out = new Float32Array(outs * w2 * h2);
  // One pixel of nothing all round.
  const pw = w + 2;
  const pad = new Float32Array(pw * (h + 2));
  for (let c = 0; c < ins; c++) {
    for (let y = 0; y < h; y++) pad.set(x.subarray((c * h + y) * w, (c * h + y + 1) * w), (y + 1) * pw + 1);
    for (let o = 0; o < outs; o++) {
      const q = (o * ins + c) * 9;
      const k0 = k[q], k1 = k[q + 1], k2 = k[q + 2], k3 = k[q + 3], k4 = k[q + 4], k5 = k[q + 5], k6 = k[q + 6], k7 = k[q + 7], k8 = k[q + 8];
      let to = o * w2 * h2;
      for (let y = 0; y < h2; y++) {
        let p = 2 * y * pw;
        for (let i = 0; i < w2; i++, p += 2, to++) {
          out[to] += k0 * pad[p] + k1 * pad[p + 1] + k2 * pad[p + 2] + k3 * pad[p + pw] + k4 * pad[p + pw + 1] + k5 * pad[p + pw + 2] + k6 * pad[p + 2 * pw] + k7 * pad[p + 2 * pw + 1] + k8 * pad[p + 2 * pw + 2];
        }
      }
    }
  }
  const n = w2 * h2;
  for (let o = 0; o < outs; o++) for (let i = o * n; i < (o + 1) * n; i++) { const v = out[i] + b[o]; out[i] = v > 0 ? v : 0; }
  return out;
}

/** How many cells are mixed at a time: every channel of them fits in a phone's nearest memory. */
const TILE = 256;

/** Mix the channels of each cell: out += w * x. Eight at a time, a tile at a time: a fifth faster than plainly. */
function mix(x: Float32Array, ins: number, n: number, { w, b }: Layer, outs: number, out: Float32Array): void {
  for (let from = 0; from < n; from += TILE) {
    const size = Math.min(TILE, n - from);
    for (let o = 0; o < outs; o++) {
      const to = out.subarray(o * n + from, o * n + from + size);
      const q = o * ins;
      const bias = b[o];
      for (let i = 0; i < size; i++) to[i] += bias;
      let c = 0;
      for (; c + 7 < ins; c += 8) {
        const a0 = w[q + c], a1 = w[q + c + 1], a2 = w[q + c + 2], a3 = w[q + c + 3], a4 = w[q + c + 4], a5 = w[q + c + 5], a6 = w[q + c + 6], a7 = w[q + c + 7];
        const p0 = c * n + from, p1 = p0 + n, p2 = p1 + n, p3 = p2 + n, p4 = p3 + n, p5 = p4 + n, p6 = p5 + n, p7 = p6 + n;
        for (let i = 0; i < size; i++) {
          to[i] += a0 * x[p0 + i] + a1 * x[p1 + i] + a2 * x[p2 + i] + a3 * x[p3 + i] + a4 * x[p4 + i] + a5 * x[p5 + i] + a6 * x[p6 + i] + a7 * x[p7 + i];
        }
      }
      for (; c < ins; c++) { const a = w[q + c]; const p = c * n + from; for (let i = 0; i < size; i++) to[i] += a * x[p + i]; }
    }
  }
}

/** How sure it must be before a symbol counts. Lower for ties alone was tried: it joined notes that are not tied. */
const SURE = 0.35;
/** A clef is kept when less sure: lib/music/page-read.ts has other ways to settle it. */
const SURE_CLEF = 0.06;

/** Mark every symbol in a strip `width` by HEIGHT. The width is a multiple of four. */
export function runNet(net: Net, strip: Float32Array, width: number): Mark[] {
  const w = width >> 2;
  const h = HEIGHT >> 2;
  const n = w * h;
  const { wide } = net;
  const half = halve(strip, 1, width, HEIGHT, net.first, net.thin);
  const x = halve(half, net.thin, width >> 1, HEIGHT >> 1, net.second, wide);
  const y = new Float32Array(wide * n);
  for (const { look, mix: m, reach } of net.rounds) {
    const r = 2 * reach;
    const pw = w + 2 * r;
    const pad = new Float32Array(pw * (h + 2 * r));
    for (let c = 0; c < wide; c++) {
      for (let j = 0; j < h; j++) pad.set(x.subarray((c * h + j) * w, (c * h + j + 1) * w), (j + r) * pw + r);
      const out = y.subarray(c * n, (c + 1) * n);
      out.fill(look.b[c]);
      for (let a = 0; a < 5; a++) {
        const q = c * 25 + a * 5;
        const k0 = look.w[q], k1 = look.w[q + 1], k2 = look.w[q + 2], k3 = look.w[q + 3], k4 = look.w[q + 4];
        for (let j = 0; j < h; j++) {
          let p = (j + a * reach) * pw;
          const end = (j + 1) * w;
          for (let i = j * w; i < end; i++, p++) out[i] += k0 * pad[p] + k1 * pad[p + reach] + k2 * pad[p + 2 * reach] + k3 * pad[p + 3 * reach] + k4 * pad[p + 4 * reach];
        }
      }
      for (let i = 0; i < n; i++) if (!(out[i] > 0)) out[i] = 0;
    }
    mix(y, wide, n, m, wide, x);
  }
  for (let i = 0; i < x.length; i++) if (!(x[i] > 0)) x[i] = 0;
  const kinds = net.names.length;
  const out = new Float32Array((kinds + 6) * n);
  mix(x, wide, n, net.head, kinds + 6, out);
  // The cells surer than the eight around them.
  const marks: Mark[] = [];
  for (let k = 0; k < kinds; k++) {
    const name = net.names[k];
    const sure = /^(G|G8|F|C)$/.test(name) ? SURE_CLEF : SURE;
    const least = Math.log(sure / (1 - sure));
    const g = name === 'black' || name === 'half' || name === 'whole' || name === 'tie' ? 0 : /^(up|dn)/.test(name) ? 2 : 4;
    const at = k * n;
    for (let j = 0; j < h; j++) {
      for (let i = 0; i < w; i++) {
        const v = out[at + j * w + i];
        if (!(v > least)) continue;
        let top = true;
        for (let b = Math.max(0, j - 1); top && b <= Math.min(h - 1, j + 1); b++) {
          for (let a = Math.max(0, i - 1); a <= Math.min(w - 1, i + 1); a++) {
            const o = out[at + b * w + a];
            if (o > v || (o === v && (b < j || (b === j && a < i)))) { top = false; break; }
          }
        }
        if (!top) continue;
        const cell = j * w + i;
        marks.push({ name, score: 1 / (1 + Math.exp(-v)), x: (i + 0.5 + out[(kinds + g) * n + cell]) * 4, y: (j + 0.5 + out[(kinds + g + 1) * n + cell]) * 4 });
      }
    }
  }
  return marks;
}
