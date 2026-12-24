// The paper in lib/page-turn.ts behaves like paper, the pages of a book lie in
// the right places, and the words of a PDF come out in order.
//
//   node tests/a-page-turns-like-paper.mjs

import { build } from 'esbuild';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

let bad = 0;
const ok = (c, m) => { if (!c) bad += 1; console.log(`${c ? 'OK ' : 'BAD'} ${m}`); };
const dir = mkdtempSync(join(tmpdir(), 'page-turn-'));
const load = async (entry) => {
  const out = join(dir, `${entry.replace(/\W/g, '_')}.mjs`);
  await build({ entryPoints: [entry], bundle: true, platform: 'node', format: 'esm', outfile: out, logLevel: 'error', external: ['react', 'react/jsx-runtime'], alias: { '@': resolve('.') } });
  return import(pathToFileURL(out).href);
};
const { reach, bendFor, seenAt, carried } = await load('lib/page-turn.ts');
const { piecesOf, paragraphsOf, foundIn, plain, lookThrough, contentsOf } = await load('lib/pdf-words.ts');

// ---- Paper ---------------------------------------------------------------------
const [w, h] = [400, 560];
let stretched = 0; let off = 0; let torn = 0; let tried = 0;
for (const holdY of [0, 140, 420, 560]) {
  for (let x = -520; x <= 520; x += 26) for (let y = -300; y <= 860; y += 58) {
    const at = reach(w, h, holdY, { x, y });
    if (Math.hypot(at.x, at.y) > Math.hypot(w, holdY) + 1 || Math.hypot(at.x, at.y - h) > Math.hypot(w, holdY - h) + 1) stretched += 1;
    const b = bendFor(w, h, holdY, at);
    if (!b) continue;
    tried += 1;
    // The held point, followed round the bend, is where the finger is.
    const s = (w - b.lx) * b.ux + (holdY - b.ly) * b.uy;
    const seen = seenAt(s, b.r);
    if (Math.hypot(w - (s - seen) * b.ux - at.x, holdY - (s - seen) * b.uy - at.y) > 1) off += 1;
    // Neither end of the spine has lifted.
    if (-b.lx * b.ux - b.ly * b.uy > 1 || -b.lx * b.ux + (h - b.ly) * b.uy > 1) torn += 1;
  }
}
ok(tried > 2000 && stretched === 0, `the paper never stretches (${tried} ways of holding it)`);
ok(off === 0, `the point that is held stays under the finger${off ? `: ${off} did not` : ''}`);
ok(torn === 0, `the page never lifts out of its spine${torn ? `: ${torn} did` : ''}`);
ok(bendFor(w, h, 500, { x: w, y: 500 }) === null, 'a page nobody has moved lies flat');
const end = carried(w, h, 500, 1);
ok(Math.abs(end.x + w) < 0.01 && Math.abs(end.y - 500) < 0.01, 'a page turned by a button ends flat on the other side');
const over = bendFor(w, h, 500, end);
ok(over.r < 0.01 && Math.abs(over.lx) < 0.01, 'and its fold is on the spine');

// ---- Which pages lie open ---------------------------------------------------------
// Read out of the component's own source, so it is the shipped rule that is tried.
const { openAt, pagesAt, nextFrom } = await (async () => {
  const src = readFileSync('components/BookPages.tsx', 'utf8');
  const from = src.indexOf('/** The first page of what lies open');
  const to = src.indexOf('interface Turning');
  const { transform } = await import('esbuild');
  const { code } = await transform(src.slice(from, to), { loader: 'ts', format: 'esm' });
  return import(`data:text/javascript,${encodeURIComponent(code)}`);
})();
for (const two of [true, false]) for (const total of [1, 2, 3, 8, 9]) {
  const seen = []; let at = 1; let steps = 0;
  for (; at !== null && steps < 40; steps += 1) { seen.push(...pagesAt(at, two, total).filter(Boolean)); at = nextFrom(at, 1, two, total); }
  const want = Array.from({ length: total }, (_, i) => i + 1).join();
  ok(seen.join() === want, `${two ? 'two at a time' : 'one at a time'}, a book of ${total} shows every page once, in order (${seen.join()})`);
}
ok(openAt(5, true) === 4 && openAt(4, true) === 4 && openAt(1, true) === 1 && openAt(5, false) === 5, 'going to page 5 opens the pages it lies on');

// ---- The words of a page -------------------------------------------------------------
const line = (str, x, y, size = 10, width = str.length * size * 0.5) => ({ str, transform: [size, 0, 0, size, x, y], width, height: size });
const said = paragraphsOf([
  line('The True Vine', 50, 700, 18),
  line('Abide in me, and I in you. As the', 50, 660), line('branch cannot bear fruit by it-', 50, 647), line('self, neither can you.', 50, 634),
  line('A second thought starts here', 50, 606), line('and goes on.', 50, 593),
]);
ok(said.length === 3 && said[0].heading && !said[1].heading, `a heading and two paragraphs (${said.length})`);
ok(said[1]?.words === 'Abide in me, and I in you. As the branch cannot bear fruit by itself, neither can you.', `a word cut by the end of a line is one word again (${said[1]?.words})`);
const columns = paragraphsOf([line('This sentence goes on', 50, 200), line('to the foot of the', 50, 187), line('next column and ends.', 320, 700), line('Then more.', 320, 687)]);
ok(columns.length === 1, `a sentence is followed over to the next column (${columns.length})`);
ok(paragraphsOf([]).length === 0, 'a photograph of a page has no words, and says so');

// ---- Finding ---------------------------------------------------------------------------
ok(plain('Niño ’tis “É”').length === 'Niño ’tis “É”'.length, 'a letter in is a letter out, so the mark lands on the word');
const hit = foundIn('Ang Niño at ang nino', 'niño', 4);
ok(hit.length === 2 && hit[0].match === 'Niño' && hit[0].page === 4, 'accents and capitals do not hide a word');
ok(foundIn('abc', 'a', 1).length === 0, 'one letter is not looked for');
const doc = { numPages: 5, getPage: async (n) => ({ getTextContent: async () => ({ items: [line(n % 2 ? `Grace on ${n}` : 'Nothing', 50, 700)] }), cleanup() {} }) };
const order = [];
await lookThrough(doc, 'grace', 3, () => true, (f) => order.push(...f.map((x) => x.page)));
ok(order.join() === '3,5,1', `it looks from the page being read, round to the start (${order.join()})`);
let looked = 0;
await lookThrough(doc, 'grace', 1, () => looked < 2, () => { looked += 1; });
ok(looked === 2, 'and stops when it is told to');
const contents = await contentsOf({ ...doc, getOutline: async () => [{ title: 'One', dest: 'a', items: [{ title: 'Deeper', dest: [{ r: 3 }] }] }, { title: 'Broken', dest: 'missing' }, { title: 'Past the end', dest: [98] }], getDestination: async (d) => (d === 'a' ? [{ r: 0 }] : null), getPageIndex: async (x) => x.r });
ok(contents.map((c) => `${c.title}:${c.page}:${c.depth}`).join() === 'One:1:0,Deeper:4:1', `contents that lead nowhere are left out (${contents.map((c) => c.title).join()})`);

// ---- What was read goes when they sign out -------------------------------------------------
const store = new Map([['hb-epub:abc', '1'], ['hb-epub-prefs', '{}'], ['hb-draft:p:me', 'half a thought'], ['hb-touch:me:p', '2026-12-24'], ['beacon-ui-theme', 'focus']]);
globalThis.localStorage = new Proxy({ getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v), removeItem: (k) => store.delete(k) }, { ownKeys: () => [...store.keys()], getOwnPropertyDescriptor: (_, k) => ({ value: store.get(k), enumerable: true, configurable: true }) });
const { readPlace, keepPlace, forgetEveryPlace, readingAs } = await load('lib/reading-place.ts');
keepPlace('book-1', { page: 47, marks: [9, 3] });
ok(readPlace('book-1', 80).page === 47 && readPlace('book-1', 80).marks.join() === '3,9', 'a book opens where it was left, with its bookmarks');
ok(readPlace('book-1', 20).page === 1, 'a page the book does not have is not gone to');
forgetEveryPlace();
ok([...store.keys()].sort().join() === 'beacon-ui-theme,hb-epub-prefs', `signing out forgets what was being read and nothing else (${[...store.keys()].join()})`);
ok(/forgetEveryPlace\(\);/.test(readFileSync('lib/live/kept.ts', 'utf8').split('export async function forgetEverythingKept')[1].split('\n}')[0]), 'and signing out calls it');

readingAs('one');
keepPlace('book-1', { page: 5, marks: [] });
readingAs('one');
ok(readPlace('book-1', 80).page === 5, 'signing in again keeps your place');
readingAs('two');
ok(readPlace('book-1', 80).page === 1, 'somebody else on this device does not find it');

// ---- A page made to be too much ----------------------------------------------------------------
const heap = Array.from({ length: 200_000 }, (_, i) => line('small', 50, 700 - i * 12));
const began = performance.now();
const held = await piecesOf({ getTextContent: async () => ({ items: heap }), cleanup() {} });
const lots = paragraphsOf(held);
const took = performance.now() - began;
ok(held.length <= 20_000 && took < 1500 && lots.every((p) => p.words.length < 7_000), `a page with far too much on it is still read quickly (${Math.round(took)} ms)`);
let asked = 0;
await contentsOf({ ...doc, getOutline: async () => Array.from({ length: 100_000 }, () => ({ title: 'x', dest: 'no' })), getDestination: async () => { asked += 1; return null; } });
ok(asked <= 2_000, `and so is a contents list that goes nowhere (${asked} looked at)`);

// ---- A note on a book takes nothing off the page ------------------------------------------------
{
  const out = join(dir, 'book-notes.mjs');
  await build({
    entryPoints: ['lib/study/book-notes.ts'], bundle: true, platform: 'node', format: 'esm', outfile: out, logLevel: 'error',
    plugins: [{ name: 'store', setup(b) { b.onResolve({ filter: /^@blocksuite\/store$/ }, () => ({ path: 'store', namespace: 'x' })); b.onLoad({ filter: /.*/, namespace: 'x' }, () => ({ contents: 'export class Text { constructor(t){ this.t = t; } get length(){ return this.t.length; } }' })); } }],
  });
  const { writeNote, notesTitle } = await import(pathToFileURL(out).href);
  const page = (last) => {
    const note = { id: 'note', children: [{ flavour: 'affine:paragraph', text: { length: 4 }, children: [] }, last] };
    return {
      note, root: { id: 'root' }, transact: (run) => run(),
      getBlocksByFlavour: (f) => (f === 'affine:note' ? [{ id: 'note', model: note }] : [{ id: 's' }]),
      deleteBlock: (b) => note.children.splice(note.children.indexOf(b), 1),
      addBlock: (flavour, props) => { note.children.push({ flavour, text: props.text, type: props.type, children: [] }); return 'n'; },
    };
  };
  const tucked = page({ flavour: 'affine:paragraph', text: { length: 0 }, children: [{ words: 'mine' }] });
  writeNote(tucked, 'A passage', 'Book, page 2', 'What I think');
  ok(tucked.note.children.length === 4 && tucked.note.children[1].children.length === 1, 'an empty line with writing tucked under it is left alone');
  const blank = page({ flavour: 'affine:paragraph', text: { length: 0 }, children: [] });
  writeNote(blank, 'A passage', 'Book, page 2', 'What I think');
  ok(blank.note.children.length === 3 && blank.note.children[1].type === 'quote', 'an empty last line gives its place to the note');
  ok(notesTitle('My  Book.pdf') === 'Notes: My Book', 'and the page is named after the book');
}

console.log(bad ? `\n${bad} failed.` : '\nALL OK');
process.exit(bad ? 1 : 0);
