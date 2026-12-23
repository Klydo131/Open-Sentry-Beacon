// The words of a PDF: as paragraphs to read large, its table of contents, and
// where a word is. All of it from the file on this device (pdf.js already has
// the words); nothing is sent anywhere.
//
// A PDF does not say where a paragraph is. It says "these letters, here". Lines
// are put together by their height on the page, and paragraphs by a gap larger
// than the usual one, a change of size, or a jump back up to a new column. That
// is a guess, and it is sometimes wrong for tables and verse, so the picture of
// the page stays one tap away (components/PdfReader.tsx).

export interface Piece { str: string; transform: number[]; width: number; height: number; hasEOL?: boolean }
export interface WordsPage {
  getTextContent(): Promise<{ items: unknown[] }>;
  cleanup(): void;
}
export interface WordsDoc {
  numPages: number;
  getPage(n: number): Promise<WordsPage>;
  getOutline?(): Promise<Array<{ title: string; dest: unknown; items?: unknown[] }> | null>;
  getDestination?(name: string): Promise<unknown[] | null>;
  getPageIndex?(ref: never): Promise<number>;
}

/** A page of small print has about three thousand. More than this is not a page anybody reads. */
const MOST_PIECES = 20_000;
const MOST_IN_A_PARAGRAPH = 6_000;

const isPiece = (v: unknown): v is Piece => !!v && typeof (v as Piece).str === 'string' && Array.isArray((v as Piece).transform);

export async function piecesOf(page: WordsPage): Promise<Piece[]> {
  return (await page.getTextContent()).items.filter(isPiece).slice(0, MOST_PIECES);
}

interface Line { words: string; y: number; x: number; size: number }

function linesOf(pieces: Piece[]): Line[] {
  const lines: Line[] = [];
  let line: (Line & { end: number }) | null = null;
  for (const p of pieces) {
    const size = Math.hypot(p.transform[2], p.transform[3]) || p.height || 10;
    const [x, y] = [p.transform[4], p.transform[5]];
    // On this line still: the same height, and not a jump back to its start.
    if (line && Math.abs(y - line.y) < Math.max(size, line.size) * 0.45 && x > line.end - size * 2) {
      const gap = x - line.end;
      line.words += (gap > size * 0.18 && !/\s$/.test(line.words) && !/^\s/.test(p.str) ? ' ' : '') + p.str;
      line.end = Math.max(line.end, x + p.width);
      if (p.str.trim()) line.size = Math.max(line.size, size);
    } else if (p.str.trim()) {
      line = { words: p.str, y, x, size, end: x + p.width };
      lines.push(line);
    }
  }
  return lines.map(({ words, y, x, size }) => ({ words: words.replace(/\s+/g, ' ').trim(), y, x, size })).filter((l) => l.words);
}

export interface Paragraph { words: string; heading: boolean }

export function paragraphsOf(pieces: Piece[]): Paragraph[] {
  const lines = linesOf(pieces);
  if (!lines.length) return [];
  const middle = (n: number[]) => [...n].sort((a, b) => a - b)[Math.floor(n.length / 2)] ?? 0;
  const size = middle(lines.flatMap((l) => Array(Math.ceil(l.words.length / 20)).fill(l.size) as number[]));
  const gaps = lines.slice(1).map((l, i) => lines[i].y - l.y).filter((g) => g > 0 && g < size * 3);
  const step = middle(gaps) || size * 1.3;
  const out: Array<Paragraph & { size: number }> = [];
  lines.forEach((l, i) => {
    const before = lines[i - 1];
    const now = out.at(-1);
    const gap = before ? before.y - l.y : 0;
    const room = !!now && now.words.length < MOST_IN_A_PARAGRAPH;
    const joins = room && before && gap > 0 && gap < step * 1.35
      && Math.abs(l.size - before.size) < size * 0.15
      && !/^([\u2022\u00b7\u25aa\u2023\u2610\u2713\u2013\u2014-]|\(?\d{1,3}[.)])\s/.test(l.words);
    // A new column starts higher up the page, in the middle of a sentence.
    const flows = room && before && gap < -step && Math.abs(l.size - before.size) < size * 0.15 && /^\p{Ll}/u.test(l.words) && !/[.!?:”"]/.test(now.words.slice(-1));
    if (joins || flows) {
      now.words = /\p{L}-$/u.test(now.words.slice(-3)) && /^\p{Ll}/u.test(l.words)
        ? now.words.slice(0, -1) + l.words
        : `${now.words} ${l.words}`;
    } else out.push({ words: l.words, heading: l.size > size * 1.15, size: l.size });
  });
  return out.map(({ words, heading }) => ({ words, heading: heading && words.length < 160 }));
}

// ---- The table of contents ---------------------------------------------------

export interface Entry { title: string; page: number; depth: number }

/** `live` answers false once nobody is waiting for it any more. */
export async function contentsOf(doc: WordsDoc, live: () => boolean = () => true): Promise<Entry[]> {
  const out: Entry[] = [];
  let looked = 0;
  const pageOf = async (dest: unknown): Promise<number | null> => {
    try {
      const at = typeof dest === 'string' ? await doc.getDestination?.(dest) : dest;
      const ref = Array.isArray(at) ? at[0] as unknown : null;
      if (typeof ref === 'number') return ref + 1;
      return ref && doc.getPageIndex ? (await doc.getPageIndex(ref as never)) + 1 : null;
    } catch { return null; }
  };
  const walk = async (items: unknown, depth: number) => {
    if (!Array.isArray(items) || depth > 3) return;
    for (const item of items as Array<{ title?: unknown; dest?: unknown; items?: unknown }>) {
      if (out.length >= 300 || (looked += 1) > 2_000 || !live()) return;
      const title = typeof item?.title === 'string' ? item.title.replace(/\s+/g, ' ').trim().slice(0, 160) : '';
      const page = title ? await pageOf(item.dest) : null;
      if (page && page <= doc.numPages) out.push({ title, page, depth });
      await walk(item?.items, depth + 1);
    }
  };
  await walk(await doc.getOutline?.().catch(() => null), 0);
  return out;
}

// ---- Finding a word ------------------------------------------------------------

/**
 * Letters as they are compared: no accents, no capitals. One letter in is one
 * letter out, so a place in this is the same place in the words themselves.
 */
export const plain = (words: string) => Array.from(words, (ch) => {
  const bare = ch.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase();
  return bare.length === ch.length ? bare : ch.toLowerCase().length === ch.length ? ch.toLowerCase() : ch;
}).join('').replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"');

export interface Found { page: number; before: string; match: string; after: string }

/** Every place `look` is in these words, with a little of what is around it. */
export function foundIn(words: string, look: string, page: number, most = 20): Found[] {
  const want = plain(look.replace(/\s+/g, ' ').trim());
  if (want.length < 2) return [];
  const text = words.replace(/\s+/g, ' ');
  const low = plain(text);
  const out: Found[] = [];
  for (let at = low.indexOf(want); at >= 0 && out.length < most; at = low.indexOf(want, at + want.length)) {
    const from = Math.max(0, at - 38);
    const to = Math.min(text.length, at + want.length + 46);
    out.push({
      page,
      before: (from > 0 ? '…' : '') + text.slice(from, at),
      match: text.slice(at, at + want.length),
      after: text.slice(at + want.length, to) + (to < text.length ? '…' : ''),
    });
  }
  return out;
}

/** Look through the whole book from page `from`, answering as it goes. One page's words are held at a time. */
export async function lookThrough(
  doc: WordsDoc, look: string, from: number, live: () => boolean,
  each: (found: Found[], looked: number, readable: boolean) => void,
): Promise<void> {
  let readable = false;
  for (let i = 0; i < doc.numPages && live(); i += 1) {
    const n = ((from - 1 + i) % doc.numPages) + 1;
    const page = await doc.getPage(n);
    const words = paragraphsOf(await piecesOf(page)).map((p) => p.words).join(' ');
    if (!live()) return;
    if (words) readable = true;
    each(foundIn(words, look, n), i + 1, readable);
    // Let a finger in between pages.
    if (i % 4 === 3) await new Promise((r) => { setTimeout(r, 0); });
  }
}
