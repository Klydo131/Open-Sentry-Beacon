// Ten minutes at home (lib/home-worship.ts): the words are the Bible's own, a
// person reads every one of them, and nothing about a home is kept or counted.
//
//   node tests/ten-minutes-at-home.mjs
import { build } from 'esbuild';
import { existsSync, mkdtempSync, readFileSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

let bad = 0;
const ok = (c, m) => { if (!c) bad += 1; console.log(`${c ? 'OK   ' : 'FAIL '} ${m}`); };
const read = (p) => readFileSync(p, 'utf8');
const code = (p) => read(p).replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
const dir = mkdtempSync(join(tmpdir(), 'at-home-'));
const load = async (entry) => {
  const out = join(dir, `${entry.replace(/\W/g, '_')}.mjs`);
  await build({ entryPoints: [entry], bundle: true, platform: 'node', format: 'esm', outfile: out, logLevel: 'error', alias: { '@': resolve('.') } });
  return import(pathToFileURL(out).href);
};
const h = await load('lib/home-worship.ts');
const { HYMNS } = await load('lib/music/hymns.ts');
const all = h.HOME_READINGS;
const CODES = { Psalm: 'PSA', Genesis: 'GEN', John: 'JHN', '1 Kings': '1KI', Luke: 'LUK', Mark: 'MRK', Matthew: 'MAT', Philippians: 'PHP', Exodus: 'EXO', Daniel: 'DAN', Isaiah: 'ISA', Ruth: 'RUT', Ephesians: 'EPH', Revelation: 'REV' };
const flat = (t) => t.trim().replace(/\s+/g, ' ');
const kjv = (book, chapter) => JSON.parse(read(`public/bible/kjv/${CODES[book]}.json`)).c[chapter - 1];

// --- the words, and the person reading them
ok(all.length === 28 && new Set(all.map((r) => r.id)).size === 28 && new Set(all.map((r) => h.placeOf(r))).size === 28, 'four weeks of readings, no two the same');
const wrongWords = [], wrongTimes = [], heavy = [];
for (const r of all) {
  const verses = h.versesOf(r);
  const chapter = kjv(r.book, r.chapter);
  if (verses.length !== r.to - r.from + 1 || verses.some((v, i) => v !== flat(chapter[r.from + i]))) wrongWords.push(r.id);
  const file = `public/bible/aloud/${r.id}.mp3`;
  if (!existsSync(file)) { wrongTimes.push(`${r.id}: no reading`); continue; }
  const { at } = h.readingOfHome(r);
  // Saved at a steady 32 thousand bits a second, so its size says its length.
  const seconds = (statSync(file).size * 8) / 32000;
  const pace = verses.map((v, i) => v.split(' ').length / ((at[i + 1] ?? seconds) - at[i]));
  if (at.length !== verses.length || at[0] !== 0 || !pace.every((p) => p > 0.8 && p < 5)) wrongTimes.push(`${r.id}: ${pace.map((p) => p.toFixed(1))}`);
  if (statSync(file).size >= 1e6) heavy.push(r.id);
}
ok(!wrongWords.length, `every verse on the page is the King James Version, word for word${wrongWords.length ? `: ${wrongWords}` : ''}`);
ok(!wrongTimes.length, `a person reads every passage, and each verse is lit when it is read${wrongTimes.length ? `: ${wrongTimes.join(' | ')}` : ''}`);
ok(!heavy.length, `and no reading is as much as the 1 MB the page says${heavy.length ? `: ${heavy}` : ''}`);
ok(h.BLESSING.join() === [24, 25, 26].map((v) => flat(JSON.parse(read('public/bible/kjv/NUM.json')).c[5][v])).join(), 'the blessing at the end is Numbers 6:24-26');

// --- the day
const at = (y, m, d, hour = 12) => new Date(y, m, d, hour);
ok([0, 1, 2, 3, 4, 5, 6].every((d) => h.indexFor(at(2026, 11, 20 + d)) % 7 === d) && new Date(2026, 11, 20).getDay() === 0, 'Sunday begins the week and Sabbath ends it');
ok(h.kindOf(h.indexFor(at(2026, 11, 25))) === 'friday' && h.kindOf(h.indexFor(at(2026, 11, 26))) === 'sabbath', 'Friday welcomes the Sabbath, and the Sabbath has its own');
ok(h.indexFor(at(2026, 11, 24, 0)) === h.indexFor(at(2026, 11, 24, 23)) && h.indexFor(at(2027, 0, 21)) === h.indexFor(at(2026, 11, 24)), 'the same all day, and round again in four weeks');
ok(h.indexFor(at(1969, 5, 1)) >= 0, 'a device with the wrong year still has a reading');
ok([5, 12, 19, 26].every((i) => /sabbath|Exodus 20|Genesis 2|Isaiah 58/i.test(h.placeOf(all[i]) + all[i].ask + all[i].pray)), 'each Friday is about the Sabbath');

// --- what is said
ok(all.every((r) => r.ask.length < 180 && r.small.length < 120 && r.pray.length < 230 && /amen\.$/i.test(r.pray)), 'short enough to read out, and every prayer ends');
ok(all.every((r) => /[?.]$/.test(r.ask) && /[?.]$/.test(r.small)), 'something for everybody and something for the youngest, every day');

// --- the hymn
const names = [...Array(28).keys()].map((i) => h.hymnFor(HYMNS, i, at(2026, 5, 1)));
ok(names.every((x) => x.words) && names.every((x, i) => i === 0 || x.id !== names[i - 1].id), 'a hymn with words each day, never the same two days running');
ok(!names.some((x) => /manger|silent|joy-to/.test(x.id)) && [...Array(28).keys()].some((i) => /manger|silent|joy-to/.test(h.hymnFor(HYMNS, i, at(2026, 11, 20)).id)), 'Christmas hymns are for December');
ok(HYMNS.every((x) => !/[*]|- /.test(h.sungWords(x.words ?? ''))) && /^Jesus loves me! This I know/.test(h.sungWords(HYMNS.find((x) => /loves/.test(x.id)).words)), 'sung words are written as a person writes them');

// --- nothing is kept, counted or told
const mine = ['lib/home-worship.ts', 'app/together/page.tsx', 'components/HomeTogether.tsx', 'components/home-worship/HomeWorship.tsx', 'components/home-worship/Hymn.tsx'];
const everything = mine.map(code).join('\n');
ok(!/localStorage|sessionStorage|indexedDB|document\.cookie|supabase|\.rpc\(|\.insert\(|fetch\(|lib\/live\/data/.test(everything), 'nothing about a home is stored on the device or sent anywhere');
ok(!/\b(streak|badge|points|missed|days in a row|completed)\b/i.test(everything), 'and nobody is told they missed a day');
ok(!/https?:\/\//.test(everything) && !/speechSynthesis/.test(everything), 'no other site, and no voice made by a machine');
const page = code('components/home-worship/HomeWorship.tsx');
ok(/useAwake\(!done\)/.test(page) && /aria-current=\{on \? 'true'/.test(page), 'the screen stays lit until the end, and the verse being read is marked by more than colour');
ok(/createPortal\(/.test(page) && /fixed inset-0/.test(page), 'the phone is passed round, so it covers the messages and the files');
ok(/dataset\.wholeScreen = '1'/.test(page) && /delete document\.documentElement\.dataset\.wholeScreen/.test(page)
   && /html\[data-whole-screen\] \[data-tutorial-bar\], html\[data-whole-screen\] \.page-note \{ display: none; \}/.test(read('app/globals.css')),
   'no strip or note covers its steps or the way out, and they come back afterwards');
ok(/dynamic\(\(\) => import\('@\/components\/home-worship\/Hymn'\)/.test(page), 'the hymn book is fetched only when somebody begins');

// --- the ways in, and no signal
ok(/'\/together'/.test(read('app/sw.js/route.ts')), 'it opens with no signal');
ok(['components/ChurchBillboard.tsx', 'components/LiveBillboard.tsx'].every((f) => /<HomeTogether \/>/.test(read(f))) && /href="\/together"/.test(read('components/study/StudyStart.tsx')) && /href: '\/together'/.test(read('lib/app-search.ts')), 'from Home on both halves, the Study Room and the search');

console.log(bad ? `RESULT: FAIL (${bad})` : 'RESULT: PASS');
process.exit(bad ? 1 : 0);
