// Guided study (lib/study/guided.ts): the readings are whole, they are where
// the app says they are, and no voice is made by a machine.
//
//   node tests/a-guided-study-is-read-by-a-person.mjs

import { build } from 'esbuild';
import { mkdtempSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

let bad = 0;
const ok = (c, m) => { if (!c) bad += 1; console.log(`${c ? 'OK   ' : 'FAIL '} ${m}`); };
const read = (f) => readFileSync(f, 'utf8');
const out = join(mkdtempSync(join(tmpdir(), 'guided-')), 'g.mjs');
await build({ entryPoints: ['lib/study/guided.ts'], bundle: true, platform: 'node', format: 'esm', outfile: out, logLevel: 'error', alias: { '@': resolve('.') } });
const g = await import(pathToFileURL(out).href);

const dir = 'public/bible/aloud';
const BIBLES = Object.keys(g.READERS);
ok(g.MEETINGS.length === 7 && BIBLES.join() === 'kjv,bsb' && BIBLES.every((v) => readdirSync(join(dir, v)).sort().join() === g.MEETINGS.map((m) => `${m.id}.mp3`).sort().join()), 'seven meetings, a reading of each in both Bibles, and none left over');
// A translation that has Peter speak of affection was here first, and was taken out.
ok(BIBLES.every((v) => { const c = JSON.parse(read(`public/bible/${v}/JHN.json`)).c[20]; return [15, 16, 17].every((n) => /I love you|I love thee/i.test(c[n])) && !/affection/.test(c.join()); }), 'and in both, Peter tells Jesus: I love you');

for (const [v, m] of BIBLES.flatMap((b) => g.MEETINGS.map((one) => [b, one]))) {
  const john = JSON.parse(read(`public/bible/${v}/JHN.json`)).c;
  const at = m.at[v];
  const who = `${v}, ${m.who}`;
  const count = m.to - m.from + 1;
  // Saved at a steady 64 thousand bits a second, so its size says its length.
  const seconds = (statSync(join(dir, v, `${m.id}.mp3`)).size * 8) / 64000;
  const gaps = at.map((t, i) => (at[i + 1] ?? seconds) - t);
  const words = (n) => john[m.chapter - 1][n].trim().split(/\s+/).length;
  ok(at.length === count && at[0] === 0 && gaps.every((x) => x > 0), `${who}: a place in the reading for each of its ${count} verses, in order`);
  // Nobody reads faster than six words a second or slower than one in two seconds (Jesus wept): a time that
  // says so is a wrong time, or words that are missing.
  const pace = gaps.map((x, i) => words(m.from + i) / x);
  ok(pace.every((p) => p > 0.5 && p < 6), `${who}: every verse has the time it takes to say (${Math.min(...pace).toFixed(1)} to ${Math.max(...pace).toFixed(1)} words a second)`);
  ok(statSync(join(dir, v, `${m.id}.mp3`)).size < 2.3e6, `${who}: small enough for a phone on prepaid data`);
}
const n = g.MEETINGS.find((m) => m.id === 'nicodemus');
ok(BIBLES.every((v) => g.verseAt(n, v, 0) === 1 && g.verseAt(n, v, n.at[v][15] - 1) === 15 && g.verseAt(n, v, n.at[v][15]) === 16 && g.verseAt(n, v, 999) === 17), 'the verse that is lit is the one being read');

// --- fetched when asked for, kept once heard, and refused when it is not a sound
let asked = 0;
let kind = 'text/html';
globalThis.fetch = async () => { asked += 1; return new Response('x', { headers: { 'content-type': kind } }); };
ok(await g.readingOf(n, 'kjv').then(() => false, () => true), 'a wifi sign-in page is not kept as a reading');
kind = 'audio/mpeg';
ok((await g.readingOf(n, 'kjv')).size === 1 && asked === 2, 'and a real one is');
const room = read('components/study/StudyGuided.tsx');
const play = room.slice(room.indexOf('const play = async'), room.indexOf('const pace ='));
ok((room.match(/readingOf\(/g) ?? []).length === 1 && play.includes('readingOf(meeting, version)'), 'a reading is fetched only when somebody presses to hear it');
ok(!/speechSynthesis|SpeechSynthesis/.test(room + read('lib/study/guided.ts')), 'no voice here is made by the device');
ok(!/https?:\/\//.test(room + read('lib/study/guided.ts')), 'and nothing here leads to another site');
ok(/startsWith\('\/bible\/'\)/.test(read('scripts/offline-files.mjs')), 'nobody downloads the readings by opening the app');
ok(/public domain/.test(read(`${dir}/CREDITS.txt`)) && /LibriVox/.test(read(`${dir}/CREDITS.txt`)) && Object.values(g.READERS).every((r) => read(`${dir}/CREDITS.txt`).includes(r.by.split(',')[0])) && room.includes('READERS[version].by'), 'and the readers are named, in the files and on the screen');

// --- the four questions are the same page for everybody, asked in their own words
ok(g.headings('ds').ask === 'What I want to ask my Guide' && !/Guide/.test(g.headings('dm').ask), 'an Explorer is asked for a question for their Guide, a Guide is not');
ok(!/\b(score|streak|correct|wrong answer)\b/i.test(room.replace(/\/\/.*$/gm, '')), 'nothing is marked and no days are counted');

console.log(bad ? `RESULT: FAIL (${bad})` : 'RESULT: PASS');
process.exit(bad ? 1 : 0);
