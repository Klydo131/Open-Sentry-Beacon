// The Music room reads the notes off a scan or a photo of printed music, on the
// phone itself (docs/MUSIC-RESEARCH.md, "Reading a scan or a photo").
//
// Two of our own CC0 scores are here as pictures of a page: turned a little, a
// shadow across them, slightly out of focus. Every note must come back. (The
// faintest mark is a tie: blurred a little more, the second page loses its one.)
// Then
// the parts that went wrong while it was built, one by one, and the promises:
// hostile pictures end quickly, what was kept is checked before it is used, and
// the "Try these" shelf holds only music that is credited.
//
//   node tests/the-music-room-reads-a-scan.mjs

import { build } from 'esbuild';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const text = (p) => fs.readFileSync(path.join(root, p), 'utf8');
let bad = 0;
const ok = (cond, msg) => { console.log(`${cond ? 'OK  ' : 'FAIL'}  ${msg}`); if (!cond) bad++; };

const out = fs.mkdtempSync(path.join(os.tmpdir(), 'beacon-scan-'));
const file = path.join(out, 'scan.mjs');
await build({
  stdin: { contents: ['page-read', 'page-net', 'page-net-numbers', 'pdf-ink', 'pdf-score', 'page-pdf', 'page-scan', 'picture-read', 'shelf', 'choir', 'explain', 'notes'].map((e) => `export * from './lib/music/${e}';`).join('\n'), resolveDir: root, loader: 'ts' },
  alias: { '@': root }, outfile: file, bundle: true, format: 'esm', platform: 'node', target: 'es2022', logLevel: 'silent',
  // Only the browser loads pdf.js by its own address.
  external: ['pdfjs-dist', 'pdfjs-dist/*'],
});
const P = await import(pathToFileURL(file).href);
const pdfjs = await import(pathToFileURL(path.join(root, 'node_modules/pdfjs-dist/legacy/build/pdf.mjs')).href);
const net = P.openNet(P.PAGE_NET);

/** A picture of a page: "P5 width height 255", then a byte of grey for each point. */
const picture = (name) => {
  const b = zlib.gunzipSync(fs.readFileSync(path.join(root, `tests/fixtures/music/${name}.pgm.gz`)));
  const end = b.indexOf(10);
  const [, w, h] = b.subarray(0, end).toString('latin1').split(' ').map(Number);
  return { width: w, height: h, grey: new Uint8Array(b.subarray(end + 1)) };
};
const said = (score) => score.lines.flatMap((l) => l.notes.map((n) => `${n.start.toFixed(2)}:${n.midi}/${n.length.toFixed(2)}`)).sort().join(' ');

// ---------------------------------------------------------------------------
// 1. WHOLE PAGES, picture to notes
// ---------------------------------------------------------------------------
let reading;
for (const name of ['hymn-in-g', 'four-parts']) {
  const truth = P.readPdfScore(await P.readPdfInk(pdfjs, new Uint8Array(fs.readFileSync(path.join(root, `tests/fixtures/music/${name}.pdf`))))).score;
  const { width, height, grey } = picture(`${name}-scan`);
  const from = performance.now();
  const steps = [];
  const read = await P.readPage(net, P.darkness(grey, width, height), async (done) => { steps.push(done); });
  const took = performance.now() - from;
  const { score, report } = P.readPdfScore([read.ink]);
  ok(said(score) === said(truth), `${name}: every note of the picture is right: pitch, start and length (${score.lines.reduce((n, l) => n + l.notes.length, 0)} notes)`);
  ok(score.key?.fifths === (truth.key?.fifths ?? 0) && score.time?.beats === truth.time.beats && score.time?.beatType === truth.time.beatType && report.unevenBars === 0, `${name}: and its key and time`);
  ok(read.sure > 0.75, `${name}: and the reader was sure of it (${read.sure.toFixed(2)})`);
  ok(steps.length === read.staves.length && steps.every((s, i) => s >= 0 && s < 1 && (!i || s > steps[i - 1])), `${name}: it says how far it is after every staff`);
  ok(took < 60000, `${name}: in good time (${Math.round(took)} ms)`);
  reading ??= read;
}

// ---------------------------------------------------------------------------
// 2. WHAT WENT WRONG WHILE IT WAS BUILT, each as small as it can be
// ---------------------------------------------------------------------------
/** A blank page to draw on; ink is 0 to 255. */
const paper = (width, height) => ({ width, height, dark: new Uint8Array(width * height) });
const rect = (p, x0, y0, x1, y1, v = 230) => { for (let y = Math.max(0, Math.round(y0)); y < Math.min(p.height, y1); y++) for (let x = Math.max(0, Math.round(x0)); x < Math.min(p.width, x1); x++) p.dark[y * p.width + x] = v; };
const staff = (p, x0, x1, mid, sp = 12) => { for (let i = -2; i <= 2; i++) rect(p, x0, mid + i * sp - 1, x1, mid + i * sp + 1); };
const middle = (s) => s.mid[s.mid.length >> 1];
{
  // Ledger lines under most of a staff, and a worn top line: four lines and the ledgers look like five.
  const p = paper(1200, 400);
  staff(p, 60, 1140, 200);
  for (let x = 120; x < 700; x += 40) rect(p, x, 235, x + 28, 237);
  rect(p, 300, 174, 520, 178, 0);
  const found = P.findPageStaves(p, 12);
  ok(found.length === 1 && Math.abs(middle(found[0]) - 200) < 3, `a staff is its own five lines, not four and the ledger lines (middle at ${found[0] && middle(found[0]).toFixed(0)}, drawn at 200)`);
}
{
  const p = paper(1200, 900);
  const at = [100, 200, 400, 500, 700, 800];
  at.forEach((y) => staff(p, 60, 1140, y));
  for (const y of [100, 700]) rect(p, 59, y - 24, 62, y + 124);
  // The middle pair's line is worn away, and its lower staff begins under a blot.
  rect(p, 60, 470, 100, 530, 0);
  const systems = P.joinStaves(p, P.findPageStaves(p, 12));
  ok(systems.map((s) => s.length).join() === '2,2,2', `a page's pairs of staves stay pairs where one joining line is worn away (${systems.map((s) => s.length).join()})`);
  const bare = paper(1200, 900);
  [100, 200, 400, 500].forEach((y) => staff(bare, 60, 1140, y));
  ok(P.joinStaves(bare, P.findPageStaves(bare, 12)).length === 4, 'and staves nothing joins are not joined');
}
{
  // The line that joins a system bends, as a photo of a curling page does.
  const p = paper(1200, 500);
  staff(p, 60, 1140, 120); staff(p, 72, 1140, 340);
  for (let y = 96; y <= 364; y++) { const x = Math.round(60 + 12 * ((y - 96) / 268) ** 2); rect(p, x - 1, y, x + 2, y + 1); }
  ok(P.joinStaves(p, P.findPageStaves(p, 12)).length === 1, 'a joining line that bends is followed');
}
{
  // Marks as the network gives them: 10 to a space, from two spaces before the staff, the middle line at 80.
  const mark = (name, u, v, score = 0.9) => ({ name, score, x: (u + 2) * 10, y: 80 + v * 10 });
  const page = (n) => { const p = paper(1200, 200 * n + 100); const mids = Array.from({ length: n }, (_, i) => 120 + 200 * i); mids.forEach((y) => staff(p, 60, 1140, y)); if (n > 1) rect(p, 59, 96, 62, mids[n - 1] + 24); return p; };
  const read = (p, marks) => { const staves = P.findPageStaves(p, 12); return P.inkOf(p, staves, marks).ink; };
  const rows = (ink, n, cps) => { const out = Array.from({ length: n }, () => []); for (const g of ink.glyphs) if (cps.includes(g.cp)) out[Math.round((g.on * (12 / 5) - 120) / 200)].push(g); return out; };

  const notes = [mark('black', 14, 0), mark('black', 18, 0.5)];
  // Four flats, where one line lost its second, one read a rest over its first, and one has a stray fifth.
  const flats = [[3.5, 0], [4.6, -1.5], [5.6, 0.5], [6.6, -1]];
  const lines = [
    [mark('G', 2, 1), ...flats.map(([u, v]) => mark('flat', u, v)), ...notes],
    [mark('G', 2, 1), ...flats.filter((_, i) => i !== 1).map(([u, v]) => mark('flat', u, v)), mark('r8', 3.5, 0, 0.4), ...notes],
    [mark('G', 2, 1), ...flats.map(([u, v]) => mark('flat', u, v)), mark('flat', 8, 2, 0.4), ...notes],
  ];
  const keys = rows(read(page(3), lines), 3, [0xe260]).map((r) => r.length);
  ok(keys.join() === '4,4,4', `every line of a system gets the key they agree on (${keys.join()} flats)`);

  const clefs = read(page(2), [[mark('G', 2, 1), ...notes], [mark('F', 2, -1, 0.2), mark('G', 2.4, -1, 0.1), ...notes]]).glyphs.filter((g) => g.cp === 0xe050 || g.cp === 0xe062).map((g) => g.cp.toString(16));
  ok(clefs.join() === 'e050,e062', `a clef the network is unsure of is settled by where it stands (${clefs.join()})`);

  const bars = [10, 20, 30].map((u) => mark('bar', u, 0));
  const voted = read(page(3), [[...bars, ...notes], [...bars.slice(0, 2), ...notes], [...bars, mark('bar', 25, 0, 0.5), ...notes]].map((l) => [mark('G', 2, 1), ...l]));
  const upright = voted.strokes.filter((s) => s.x1 === s.x2 && s.y2 - s.y1 < 25).length;
  ok(upright === 9, `bar lines are voted on by the system: a lost one comes back, a lone one goes (${upright} of 9)`);

  // The little note of a tempo mark stands above the staff with no ledger line; a real high note has one.
  const p = page(1);
  rect(p, 60 + 20 * 12 - 10, 120 - 36 - 1, 60 + 20 * 12 + 11, 120 - 36 + 1);
  const heads = read(p, [[mark('G', 2, 1), mark('black', 10, -3.5), mark('black', 20, -3), mark('black', 25, 0)]]).glyphs.filter((g) => g.cp === 0xe0a4).length;
  ok(heads === 2, `a note above the staff with no ledger line is the tempo mark's, not the tune's (${heads} notes of 2)`);
}

// ---------------------------------------------------------------------------
// 3. PICTURES MADE TO DO HARM, OR OF NOTHING
// ---------------------------------------------------------------------------
{
  const blank = await P.readPage(net, P.darkness(new Uint8Array(800 * 1000).fill(240), 800, 1000));
  ok(blank === null, 'a blank page has no staves, and is said to have none');
  let seed = 3;
  const noise = Uint8Array.from({ length: 1240 * 1754 }, () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed >> 23; });
  const from = performance.now();
  await P.readPage(net, P.darkness(noise, 1240, 1754));
  ok(performance.now() - from < 60000, `a page of noise ends (${Math.round(performance.now() - from)} ms)`);
  ok(await P.readPage(net, { width: 100000, height: 100000, dark: new Uint8Array(0) }) === null, 'a picture larger than the room reads is refused before it is looked at');
  // Nothing but lines: as many staves as a page can hold, and no more.
  const lined = paper(1200, 1700);
  for (let y = 20; y < 1680; y += 12) rect(lined, 40, y, 1160, y + 2);
  ok(P.findPageStaves(lined, 12).length <= P.PAGE_LIMITS.staves, 'a page ruled from top to bottom stays within the most staves a page may have');
}

// ---------------------------------------------------------------------------
// 4. WHAT IS KEPT IS CHECKED, AND A DOUBTFUL READING IS REFUSED
// ---------------------------------------------------------------------------
{
  const mid = [...reading.staves[0].mid].filter((_, i) => i % 4 === 0).map((v) => v / reading.scale);
  const good = [{ ink: reading.ink, sure: reading.sure, staves: [{ y: mid[0], x: 0, step: 10, mid }] }];
  ok(P.scoreOfPictures(good, 'Kept').score.lines.length === 2, 'a reading that was kept opens again');
  const refused = (pages) => { try { P.scoreOfPictures(pages, 'x'); return ''; } catch (e) { return e instanceof P.PdfScoreError ? e.message : `threw ${e.name}`; } };
  const spoiled = [null, 'x', [], [null], [{}], [{ ...good[0], sure: NaN }], [{ ...good[0], ink: { ...good[0].ink, glyphs: [{ cp: 1 }] } }],
    [{ ...good[0], staves: [{ y: 1, x: 0, step: 0, mid: [1] }] }], Array.from({ length: P.PICTURE_PAGES + 1 }, () => good[0])];
  ok(spoiled.every((s) => /could not be used/.test(refused(s))), 'and one that was spoiled is refused in plain words');
  ok(/too unclear/.test(refused([{ ...good[0], sure: 0.3 }])), 'a reading the network was guessing at is refused, with what helps');
  ok(/No lines of music/.test(refused([{ ...good[0], staves: [] }])), 'and pages with no music are said to have none');
}

// ---------------------------------------------------------------------------
// 4b. A HYMN IS FOUR VOICES, and nothing else is made into one
// ---------------------------------------------------------------------------
{
  const chords = (id, name, list) => ({ id, name, notes: list.flatMap((c, i) => c.map((midi, k) => ({ start: i, length: 1, midi, ...(k ? {} : { lyric: 'la' }) }))) });
  const top = [[67, 62], [69, 64], [71, 62], [67], [72, 64], [71, 62], [69, 60], [67, 59]];
  const low = [[59, 43], [60, 48], [59, 43], [55], [55, 48], [59, 43], [54, 50], [55, 43]];
  const hymn = { title: 't', tempo: 90, length: 8, key: { fifths: 1 }, lines: [chords('P1/1', 'Part 1', top), chords('P2/1', 'Part 2', low)] };
  const choir = P.asChoir(hymn);
  const sung = Object.fromEntries(choir.lines.map((l) => [l.name, l.notes.map((n) => n.midi).join()]));
  ok(sung.Soprano === '67,69,71,67,72,71,69,67' && sung.Alto === '62,64,62,67,64,62,60,59' && sung.Tenor === '59,60,59,55,55,59,54,55' && sung.Bass === '43,48,43,55,48,43,50,43', 'two notes on one stem are two voices, and one note alone is sung by both');
  ok(choir.lines[1].notes.every((n) => n.lyric === 'la') && P.keyName(choir) === 'G major', 'each voice has the words, and the bass says the key');
  ok(P.asChoir({ ...hymn, lines: [chords('P1/1', 'Violin', top), hymn.lines[1]] }).lines.length === 2, 'parts that have names keep them');
  const piano = top.map((c, i) => (i % 2 ? [c[0]] : [c[0], c[0] - 4, c[0] - 7]));
  ok(P.asChoir({ ...hymn, lines: [chords('P1/1', 'Part 1', piano), hymn.lines[1]] }).lines.length === 2, 'and piano music stays two hands');
  ok(P.midiName(68, -4) === 'A♭4' && P.midiName(68, 3) === 'G♯4', 'a piece in flats names its notes in flats');
}

// ---------------------------------------------------------------------------
// 5. A PHOTOGRAPHED PAGE KEPT AS A PDF, AND ITS CORNERS
// ---------------------------------------------------------------------------
{
  // The smallest JPEG there is will do: a PDF holds it as it is.
  const jpeg = Uint8Array.from(Buffer.from('/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AVN//2Q==', 'base64'));
  const pdf = P.pagesAsPdf([{ jpeg, width: 1654, height: 2339 }, { jpeg, width: 1654, height: 2339 }]);
  const task = pdfjs.getDocument({ data: new Uint8Array(await pdf.arrayBuffer()), verbosity: 0, stopAtErrors: true });
  const doc = await task.promise;
  const size = (await doc.getPage(2)).getViewport({ scale: 1 });
  ok(doc.numPages === 2 && Math.abs(size.height / size.width - 2339 / 1654) < 0.01, 'photographed pages become one PDF, each page the shape of its photo');
  await task.destroy();

  const w = 600, h = 800;
  const data = new Uint8ClampedArray(w * h * 4).fill(255);
  // Light paper on a dark table, leaning.
  const inside = (x, y) => x > 90 + y * 0.05 && x < 500 + y * 0.03 && y > 70 + x * 0.04 && y < 720 - x * 0.02;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = inside(x, y) ? 225 : 60; const i = (y * w + x) * 4; data[i] = data[i + 1] = data[i + 2] = v; }
  const c = P.findPage({ width: w, height: h, data });
  const want = [[94, 74], [503, 90], [521, 710], [126, 717]];
  const far = c ? Math.max(...c.map((p, i) => Math.hypot(p[0] - want[i][0], p[1] - want[i][1]))) : Infinity;
  ok(far < 14, `the four corners of a page on a table are found (the worst ${far.toFixed(0)} points out)`);
  const lamps = new Uint8ClampedArray(w * h * 4).fill(40);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if ((x - 100) ** 2 + (y - 100) ** 2 < 2500 || (x - 450) ** 2 + (y - 600) ** 2 < 4900) lamps.fill(240, (y * w + x) * 4, (y * w + x) * 4 + 4);
  ok(P.findPage({ width: w, height: h, data: lamps }) === null, 'and where there is no page to be seen, no corners are made up');
}

// ---------------------------------------------------------------------------
// 5b. A SCAN PACKED THE WAY A FAX IS, as most scanned PDFs are. pdf.js drew
//     these blank and said nothing until it was told where its decoders are.
// ---------------------------------------------------------------------------
{
  spawnSync(process.execPath, ['scripts/pdf-decoders.mjs'], { cwd: root });
  const folder = path.join(root, 'public/pdfjs');
  // As an address, which is what the app gives and what Windows needs.
  const decoders = `${pathToFileURL(folder).href}/`;
  const task = pdfjs.getDocument({ data: new Uint8Array(fs.readFileSync(path.join(root, 'public/music/hosanna.pdf'))), useWasm: false, wasmUrl: decoders, isOffscreenCanvasSupported: false, isImageDecoderSupported: false, verbosity: 0 });
  const page = await (await task.promise).getPage(1);
  const { fnArray, argsArray } = await page.getOperatorList();
  const at = fnArray.findIndex((fn) => fn === pdfjs.OPS.paintImageXObject || fn === pdfjs.OPS.paintImageMaskXObject);
  const arg = at < 0 ? null : argsArray[at][0];
  const id = typeof arg === 'string' ? arg : arg?.data;
  const image = typeof id === 'string' ? await Promise.race([new Promise((done) => (id.startsWith('g_') ? page.commonObjs : page.objs).get(id, done)), new Promise((done) => setTimeout(done, 5000))]) : arg;
  const bytes = image?.data;
  ok(bytes?.length > 100000 && bytes.some((b) => b === 0) && bytes.some((b) => b === 255), 'a scan packed like a fax is unpacked, with its ink and its paper');
  await task.destroy();
  const pkg = JSON.parse(text('package.json'));
  ok([pkg.scripts.prebuild, pkg.scripts.predev].every((s) => /node scripts\/pdf-decoders\.mjs/.test(s)), 'every build and dev server puts the decoders in place');
  ok(['LICENSE_JBIG2.txt', 'LICENSE_OPENJPEG.txt'].every((f) => fs.existsSync(path.join(folder, f))), 'with their licences beside them');
  const drawn = ['components/PdfReader.tsx', 'components/music/SheetMusic.tsx', 'lib/music/picture-read.ts'];
  ok(drawn.every((f) => /openPdf<\w+>\(/.test(text(f)) && !text(f).includes('getDocument(')), 'and everything that draws a PDF opens it the one way that knows them');
  const opener = text('lib/pdfjs.ts').split('getDocument({')[1]?.slice(0, 400) ?? '';
  ok(/\.\.\.pictures\(\)/.test(opener) && /maxImageSize: LARGEST_PICTURE/.test(opener) && /\bworker,/.test(opener), 'which limits the size of a picture, and can end its own thread');
  ok(/useWasm: false/.test(text('lib/pdfjs.ts')), 'and none of them runs WebAssembly');
}

// ---------------------------------------------------------------------------
// 6. THE SHELF, AND THE PROMISES READ FROM THE CODE
// ---------------------------------------------------------------------------
{
  const credits = text('public/music/CREDITS.txt');
  const files = fs.readdirSync(path.join(root, 'public/music'));
  for (const piece of P.SHELF) {
    const pdf = fs.readFileSync(path.join(root, `public/music/${piece.file}.pdf`));
    ok(/^[a-z-]+$/.test(piece.file) && pdf.subarray(0, 5).toString() === '%PDF-' && files.includes(`${piece.file}.png`) && credits.includes(`${piece.file}.pdf`), `the shelf's ${piece.title} is there, with its picture and its credit`);
    if (piece.scan) continue;
    const { score } = P.readPdfScore(await P.readPdfInk(pdfjs, new Uint8Array(pdf)));
    const n = score.lines.reduce((a, l) => a + l.notes.length, 0);
    if (/^Hymn/.test(piece.what)) {
      const choir = P.asChoir(score);
      ok(choir.lines.map((l) => l.name).join() === 'Soprano,Alto,Tenor,Bass' && / major$/.test(P.keyName(choir)), `it is taken apart into four voices, in ${P.keyName(choir)}`);
    } else ok(P.asChoir(score) === score, 'a piece that names its own parts is left as it is');
    ok(score.lines.length >= 2 && n > 60, `and its notes are read from the print: ${score.lines.length} parts, ${n} notes`);
  }
  const known = new Set(['CREDITS.txt', ...P.SHELF.flatMap((p) => [`${p.file}.pdf`, `${p.file}.png`])]);
  ok(files.every((f) => known.has(f)), 'and nothing else is in its folder');
  ok(/startsWith\('\/music\/'\)/.test(text('scripts/offline-files.mjs')), 'nobody downloads the shelf before they open a piece from it');
  const reader = ['page-read', 'page-net', 'page-worker', 'picture-read', 'page-pdf'].map((f) => text(`lib/music/${f}.ts`)).join('\n').replace(/\/\/[^\n]*|\/\*[\s\S]*?\*\//g, '');
  ok(!/\bfetch\(|XMLHttpRequest|WebSocket|sendBeacon|WebAssembly|\beval\(|new Function/.test(reader), 'the page is read on the phone: nothing is sent, and no code is made from text');
}

fs.rmSync(out, { recursive: true, force: true });
console.log(bad ? `\nRESULT: ${bad} FAILURE(S)` : '\nRESULT: ALL OK');
process.exit(bad ? 1 : 0);
