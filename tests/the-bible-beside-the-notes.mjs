// The Bible beside the notes in the Study Room.
//
// WHAT CAN GO WRONG HERE. A whole Bible is in the repository as
// files nobody will ever read through in a review. Scripture is not
// ours to edit, not even by accident. So the words are pinned by a digest, and this reads the arithmetic
// around them: every book and chapter is there, a place somebody types is the
// place that opens, a quote carries its source, and nobody pays for any of it
// before they open it.
//
// tests/e2e/study-bible.js walks it in a browser.
//
//   node tests/the-bible-beside-the-notes.mjs

import { build } from 'esbuild';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
const code = (p) => read(p).replace(/\{\/\*[\s\S]*?\*\/\}|\/\*[\s\S]*?\*\/|(^|\s)\/\/[^\n]*/g, '$1');

let bad = 0;
const ok = (cond, msg) => {
  console.log(`${cond ? 'OK  ' : 'FAIL'}  ${msg}`);
  if (!cond) bad++;
};
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

const out = fs.mkdtempSync(path.join(os.tmpdir(), 'beacon-bible-'));
const file = path.join(out, 'bible.mjs');
await build({
  stdin: { contents: "export * from './lib/study/bible'; export * from './lib/study/from-memory';", resolveDir: root, loader: 'ts' }, alias: { '@': root }, outfile: file,
  bundle: true, format: 'esm', platform: 'node', target: 'es2022', logLevel: 'silent',
});
// The app fetches a book by its address; here the address is read off the disk.
const asked = [];
globalThis.fetch = async (url) => {
  asked.push(String(url));
  const at = path.join(root, 'public', ...String(url).split('/').filter(Boolean));
  return fs.existsSync(at) ? new Response(fs.readFileSync(at)) : new Response('', { status: 404 });
};
const B = await import(pathToFileURL(file).href);

// ---------------------------------------------------------------------------
// 1. THE WORDS, WHOLE AND UNCHANGED
// ---------------------------------------------------------------------------
// The digest of every book in order. It changes when a text is rebuilt from a
// newer release (docs/BIBLE-TEXTS.md): read what changed, then write the new
// one here and raise KEPT in lib/study/bible.ts in the same commit.
const DIGEST = {
  kjv: 'e3b51a327440dd3ff5bc294458e8d84e009984858307472aac17f06f8aca7da5',
};
const VERSES = { kjv: 31102 };
const MISSING = {
  kjv: [],
};
for (const id of Object.keys(B.VERSIONS)) {
  const dir = path.join(root, 'public/bible', id);
  const there = fs.readdirSync(dir).sort();
  ok(same(there, B.BOOKS.map((b) => `${b.code}.json`).sort()), `${id}: 66 books and nothing else (${there.length} files)`);
  const hash = crypto.createHash('sha256');
  const wrong = [];
  const missing = [];
  const marks = new Set();
  let verses = 0;
  for (const b of B.BOOKS) {
    const raw = fs.readFileSync(path.join(dir, `${b.code}.json`), 'utf8');
    hash.update(raw);
    const book = JSON.parse(raw);
    if (book.c.length !== b.chapters) wrong.push(`${b.code} has ${book.c.length} chapters, not ${b.chapters}`);
    book.c.forEach((chapter, ci) => chapter.forEach((verse, n) => {
      for (const ch of verse) if (!/[\p{L}\p{N} \n\t.,;:!?()[\]'‘’“”–—…-]/u.test(ch)) marks.add(ch);
      if (!n) return;
      verses += 1;
      if (!verse) missing.push(`${b.code} ${ci + 1}:${n}`);
    }));
  }
  ok(!wrong.length, `${id}: every book has its chapters${wrong.length ? `: ${wrong.join('; ')}` : ''}`);
  ok(verses === VERSES[id], `${id}: ${verses} verses`);
  ok(same(missing, MISSING[id]), `${id}: the verses it does not have are the known ones (${missing.join(', ') || 'none'})`);
  ok(!marks.size, `${id}: no leftover marks from the files it was made from (${[...marks].join(' ') || 'none'})`);
  const got = hash.digest('hex');
  ok(got === DIGEST[id], `${id}: the words are the ones that were checked${got === DIGEST[id] ? '' : ` (they are now ${got})`}`);
}
{
  const john = (await B.readBook('kjv', 'JHN')).c;
  const psalm = (await B.readBook('kjv', 'PSA')).c;
  ok(B.flat(john[2][16]).startsWith('For God so loved the world') && B.flat(john[10][35]) === 'Jesus wept.',
     'John 3:16 and 11:35 are where they should be');
  ok(psalm[22][0] === 'A Psalm of David.' && psalm[118].length === 177, 'a psalm keeps its title above verse 1, and Psalm 119 its 176 verses');
  let refused = false;
  await B.readBook('kjv', 'XXX').catch(() => { refused = true; });
  ok(refused, 'a book that is not there is an error, not an empty page');

  // A wifi sign-in page answers 200 to anything. It is not kept as a book, and
  // one already kept is thrown away and fetched again.
  const shelf = new Map();
  const cache = { match: async (u) => shelf.get(u)?.clone(), put: async (u, r) => { shelf.set(u, r); }, delete: async (u) => shelf.delete(u) };
  const real = globalThis.fetch;
  const had = globalThis.caches;
  Object.defineProperty(globalThis, 'caches', { value: { open: async () => cache }, configurable: true });
  const page = () => new Response('<html>Sign in to this wifi</html>');
  globalThis.fetch = async () => page();
  let said = 0;
  await B.readBook('kjv', 'MRK').catch(() => { said += 1; });
  ok(said === 1 && !shelf.size, 'a page that is not a book is an error, and is not kept');
  shelf.set('/bible/kjv/MRK.json', page());
  globalThis.fetch = async () => new Response(fs.readFileSync(path.join(root, 'public/bible/kjv/MRK.json')));
  const mark = await B.readBook('kjv', 'MRK').catch(() => null);
  ok(mark?.c.length === 16 && (await shelf.get('/bible/kjv/MRK.json').json()).n === mark.n, 'and one kept by mistake is replaced');
  globalThis.fetch = real;
  Object.defineProperty(globalThis, 'caches', { value: had, configurable: true });
}

// The verses this church's teaching rests on, where translations part ways. A
// Bible added later has to pass here first (docs/BIBLE-TEXTS.md).
for (const id of Object.keys(B.VERSIONS)) {
  const at = async (code, chapter, verse) => B.flat((await B.readBook(id, code)).c[chapter - 1][verse]);
  ok(/sanctuary be cleansed/.test(await at('DAN', 8, 14)) && /do his commandments/i.test(await at('REV', 22, 14))
    && /keep the commandments of God/.test(await at('REV', 14, 12)) && !/foods? (are )?clean/i.test(await at('MRK', 7, 19))
    && /dead know not/.test(await at('ECC', 9, 5)) && /transgression of the law/.test(await at('1JN', 3, 4))
    && /I love/.test(await at('JHN', 21, 15)), `${id}: the verses a teacher will look up first read as they should`);
}

// ---------------------------------------------------------------------------
// 1b. VERSES THAT SPEAK OF THE SAME THING
// ---------------------------------------------------------------------------
{
  const RELATED = 'bbc799c942a7b59831fce34029e7ba9c8d347d65744e8fb58bd216c8dccf5536';
  const dir = path.join(root, 'public/bible/related');
  ok(same(fs.readdirSync(dir).sort(), B.BOOKS.map((b) => `${b.code}.json`).sort()), 'related: 66 books and nothing else');
  const hash = crypto.createHash('sha256');
  const lost = [];
  let places = 0;
  const kjv = Object.fromEntries(B.BOOKS.map((b) => [b.code, JSON.parse(fs.readFileSync(path.join(root, 'public/bible/kjv', `${b.code}.json`), 'utf8')).c]));
  for (const b of B.BOOKS) {
    const raw = fs.readFileSync(path.join(dir, `${b.code}.json`), 'utf8');
    hash.update(raw);
    for (const [from, list] of Object.entries(JSON.parse(raw))) {
      const [c, v] = from.split(':').map(Number);
      if (!kjv[b.code][c - 1]?.[v]) lost.push(`${b.code} ${from}`);
      for (const p of list.split(' ')) {
        places += 1;
        const m = p.match(/^([0-9A-Z]{3})(\d+):(\d+)(?:-(\d+))?$/);
        if (!m || !kjv[m[1]]?.[m[2] - 1]?.[m[3]] || (m[4] && !kjv[m[1]][m[2] - 1][m[4]])) lost.push(`${b.code} ${from} to ${p}`);
      }
    }
  }
  ok(places > 180_000 && !lost.length, `related: every one of ${places} places is a verse that exists (${lost.length ? `${lost.length} do not: ${lost.slice(0, 5).join('; ')}` : 'none lost'})`);
  const got = hash.digest('hex');
  ok(got === RELATED, `related: the places are the ones that were checked${got === RELATED ? '' : ` (they are now ${got})`}`);

  const say = (list) => list.map((p) => `${p.book} ${p.chapter}:${p.from}${p.to > p.from ? `-${p.to}` : ''}`);
  const one = say(await B.relatedTo('JHN', 3, [16]));
  ok(one.length === 8 && one.includes('ROM 5:8'), `John 3:16 leads to Romans 5:8 (${one.join(', ')})`);
  // Every three verses together in Romans: a short example had no repeats to catch.
  const poor = [];
  for (let c = 1; c <= 16; c += 1) for (let v = 1; v < kjv.ROM[c - 1].length - 2; v += 1) {
    const list = await B.relatedTo('ROM', c, [v, v + 1, v + 2]);
    const own = list.some((p) => p.book === 'ROM' && p.chapter === c && p.from <= v + 2 && p.to >= v);
    if (own || new Set(say(list)).size !== list.length || list.length > B.RELATED_MAX) poor.push(`${c}:${v}`);
  }
  ok(!poor.length, `three verses together give at most ${B.RELATED_MAX} places, none twice and none of the three (${poor.slice(0, 4).join(', ') || 'all of Romans'})`);
  ok(same(await B.relatedTo('JHN', 3, [999]), []), 'a verse with nothing listed gives nothing, not an error');
  const panel = read('components/study/StudyBible.tsx');
  ok(/From OpenBible\.info/.test(panel) && /CC BY 4\.0, shortened/.test(panel) && /OpenBible\.info/.test(read('NOTICES.md')) && /OpenBible\.info/.test(read('docs/BIBLE-TEXTS.md')),
     'and whoever gathered them is named where they are read, with the licence and that they were shortened');
}

// ---------------------------------------------------------------------------
// 2. A PLACE SOMEBODY TYPES IS THE PLACE THAT OPENS
// ---------------------------------------------------------------------------
{
  const places = {
    'John 3:16': ['JHN', 3, 16, 16],
    'Jn 3:16-18': ['JHN', 3, 16, 18],
    'juan 3.16': ['JHN', 3, 16, 16],
    '1 cor 13': ['1CO', 13],
    'I Corinthians 13:4': ['1CO', 13, 4, 4],
    '1cor13:4': ['1CO', 13, 4, 4],
    '2 Mga Taga-Corinto 5:17': null,
    '2 taga corinto': null,
    '2 mga taga corinto 5:17': ['2CO', 5, 17, 17],
    'Mga Awit 23': ['PSA', 23],
    'ps 23 4': ['PSA', 23, 4, 4],
    'Mga Gawa 2:38': ['ACT', 2, 38, 38],
    'Pahayag 14:6–12': ['REV', 14, 6, 12],
    'Jude 5': ['JUD', 1, 5, 5],
    'Kawikaan 3:5-6': ['PRO', 3, 5, 6],
    'gen': ['GEN', 1],
    'Philem 6': ['PHM', 1, 6, 6],
    'Phil 4:13': ['PHP', 4, 13, 13],
    'John 22': null,
    'John 0': null,
    'John 3:0': null,
    'the love of God': null,
    '': null,
  };
  for (const [typed, want] of Object.entries(places)) {
    const p = B.parsePlace(typed);
    const got = p && [p.book, p.chapter, ...(p.from ? [p.from, p.to] : [])];
    ok(same(got, want), `"${typed}" ${want ? `opens ${want.join(' ')}` : 'is not a place'}${same(got, want) ? '' : ` (got ${JSON.stringify(got)})`}`);
  }
  const lost = B.BOOKS.flatMap((b) => [b.name, b.code, ...b.also].filter((n) => B.findBook(n)?.code !== b.code).map((n) => `${n} -> ${B.findBook(n)?.name}`));
  ok(!lost.length, `every name of every book finds that book${lost.length ? `: ${lost.join(', ')}` : ''}`);
}

// ---------------------------------------------------------------------------
// 3. A QUOTE SAYS WHERE IT IS FROM, AND WHAT WAS LEFT OUT
// ---------------------------------------------------------------------------
{
  ok(B.nameOf('PSA', 23, [4, 1, 2, 2]) === 'Psalm 23:1-2, 4' && B.nameOf('JHN', 3) === 'John 3', 'verses are named in runs, once each, in order');
  const psalm = (await B.readBook('kjv', 'PSA')).c[22];
  const q = B.quoteOf(psalm, 'PSA', 23, [1, 3], 'kjv');
  ok(q === 'The LORD is my shepherd; I shall not want. … He restoreth my soul: he leadeth me in the paths of righteousness for his name’s sake.\nPsalm 23:1, 3 (KJV)',
     'a quote is the words on one line, a mark where a verse was skipped, then the place and the translation');
  ok(B.quoteOf(['', 'First.', ''], 'ACT', 8, [1, 2], 'kjv').endsWith('Acts 8:1 (KJV)'), 'a verse the translation does not have is never quoted');
}

// ---------------------------------------------------------------------------
// 4. FINDING WORDS
// ---------------------------------------------------------------------------
{
  const wept = await B.search('kjv', 'Jesus wept');
  ok(wept.found.some((f) => f.book === 'JHN' && f.chapter === 11 && f.verse === 35), `"Jesus wept" finds John 11:35 (${wept.total} found)`);
  const beloved = await B.search('kjv', 'eloved');
  ok(beloved.total === 0, 'a word is found by how it begins, not by its middle');
  const love = await B.search('kjv', 'LOVE');
  ok(love.total > B.FOUND_MAX && love.found.length === B.FOUND_MAX, `a common word is counted in full and listed to ${B.FOUND_MAX} (${love.total})`);
  const marks = await B.search('kjv', '“God’s”');
  const plain = await B.search('kjv', "God's");
  ok(marks.total > 0 && marks.total === plain.total, 'curly marks and straight ones find the same');
  ok((await B.search('kjv', ' ,. ')).total === 0, 'nothing typed finds nothing');
}

// ---------------------------------------------------------------------------
// 5. FROM MEMORY: each step hides more
// ---------------------------------------------------------------------------
{
  const verse = B.flat((await B.readBook('kjv', 'JHN')).c[2][16]);
  const hidden = B.MEMORY_STEPS.map((_, i) => B.hideWords(verse, i));
  const count = hidden.map((words) => words.filter((w) => w.hidden).length);
  ok(count[0] > 0 && count[0] < count[1] && count[1] === count[2], `more is hidden at each step (${count.join(', ')} of ${hidden[0].length} words)`);
  ok(hidden.every((words) => words.map((w) => w.word).join(' ') === verse), 'and the verse itself is never changed');
  ok(hidden[1][2].show === 's_' && hidden[2][2].show === '__' && hidden[2].every((w) => !/[\p{L}\p{N}]/u.test(w.show)),
     'first a letter is left, then none');
}

// ---------------------------------------------------------------------------
// 6. NOBODY PAYS FOR IT BEFORE IT IS OPENED, AND NOBODY OUTSIDE HEARS OF IT
// ---------------------------------------------------------------------------
{
  const PANEL = 'components/study/StudyBible';
  const files = [];
  const walk = (dir) => {
    for (const e of fs.readdirSync(path.join(root, dir), { withFileTypes: true })) {
      if (e.isDirectory()) walk(`${dir}/${e.name}`);
      else if (/\.tsx?$/.test(e.name)) files.push(`${dir}/${e.name}`);
    }
  };
  ['app', 'components', 'lib'].forEach(walk);
  const importing = (what) => files.filter((f) => new RegExp(`^\\s*import (?!type )[^;]*${what}['"]`, 'm').test(code(f)));
  ok(same(importing('study/StudyBible'), []), 'the panel is never imported outright');
  ok(/await import\('@\/components\/study\/StudyBible'\)/.test(code('components/study/StudyRoomEditor.tsx')), 'it is fetched when somebody presses Bible');
  // The guided study reads its passages from it (24 December 2026), and is held
  // to the same rule: nobody fetches it by opening the room.
  const GUIDED = 'components/study/StudyGuided';
  ok(same(importing('study/bible'), [`${PANEL}.tsx`, `${GUIDED}.tsx`]), `only the panel and the guided study read the Bible (${importing('study/bible').join(', ')})`);
  ok(same(importing('study/StudyGuided'), []) && /await import\('@\/components\/study\/StudyGuided'\)/.test(code('components/study/StudyRoomEditor.tsx')), 'and the guided study is fetched when somebody opens it, never outright');

  ok(/!f\.startsWith\('\/bible\/'\)/.test(code('scripts/offline-files.mjs')), 'its 8 MB is not in the list every phone fetches for no signal');
  ok(/pathname\.startsWith\('\/bible\/'\)\) return;/.test(read('app/sw.js/route.ts')), 'and the worker does not keep a second copy of what the app keeps');
  ok(!/beacon-/.test(code('lib/study/bible.ts').match(/const KEPT = '([^']*)'/)?.[1] ?? 'beacon-'), 'the kept books are not in a cache an update throws away');

  ok(asked.length > 0 && asked.every((u) => /^\/bible\/(kjv|related)\/[A-Z0-9]{3}\.json$/.test(u)), 'every address asked for is this app\'s own');
  for (const f of [`${PANEL}.tsx`, 'lib/study/bible.ts']) {
    const src = code(f);
    ok(!/https?:\/\/|dangerouslySetInnerHTML|innerHTML|\beval\(|new Function|lib\/live\/|supabase/i.test(src), `${f} reaches no other site, no database, and writes no raw HTML`);
  }
  ok(!/localStorage/.test(code(`${PANEL}.tsx`)) && /beacon\.bible\.\$\{who\}/.test(code(`${PANEL}.tsx`)), 'the place somebody left off is their own, and gone when the tab closes');
}

// ---------------------------------------------------------------------------
// 7. WHERE THE TEXTS COME FROM IS WRITTEN DOWN
// ---------------------------------------------------------------------------
{
  const doc = read('docs/BIBLE-TEXTS.md');
  ok(Object.values(B.VERSIONS).every((v) => doc.includes(v.name)) && /United Kingdom/.test(doc) && /build-bible\.mjs/.test(doc),
     'docs/BIBLE-TEXTS.md names it, what it asks of a copy, and how to make it again');
}

fs.rmSync(out, { recursive: true, force: true });
console.log(bad ? `\n${bad} check(s) failed` : '\nAll checks passed');
process.exit(bad ? 1 : 0);
