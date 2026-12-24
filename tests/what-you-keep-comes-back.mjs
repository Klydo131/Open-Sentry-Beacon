// Review in the Study Room: when a card comes back, and that it is kept safely.
//
//   node tests/what-you-keep-comes-back.mjs
//
// Checked without a browser: the days themselves, across the end of a month
// and a clock change; that a card written badly by something else cannot break
// the room; and that two devices reviewing different cards lose neither.
// tests/e2e/study-review.js uses it as a person would.

import { build } from 'esbuild';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import * as Y from 'yjs';

process.env.TZ = 'America/New_York'; // a place whose clocks change
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let bad = 0;
const ok = (c, m) => { if (!c) bad++; console.log(`${c ? 'OK  ' : 'FAIL'}  ${m}`); };

const out = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'beacon-review-')), 'review.mjs');
await build({
  stdin: { contents: "export * from './lib/study/review';\n", resolveDir: root, loader: 'ts' },
  alias: { '@': root }, outfile: out, bundle: true, format: 'esm', platform: 'node', target: 'es2020', logLevel: 'silent',
});
const R = await import(pathToFileURL(out).href);

// --- The days ---------------------------------------------------------------
ok(R.dayAfter('2026-12-31', 1) === '2027-01-01' && R.dayAfter('2028-02-28', 1) === '2028-02-29', 'a day after is counted on the calendar, over a year and a leap day');
ok(R.dayAfter('2026-03-07', 1) === '2026-03-08' && R.dayAfter('2026-03-08', 1) === '2026-03-09' && R.dayAfter('2026-10-31', 2) === '2026-11-02', 'and over the nights the clocks change');

const noon = new Date(2026, 5, 1, 12).getTime();
const card = R.newCard('a', 'verse', '  John 3:16   (KJV) ', 'For God so loved the world', noon);
ok(card.front === 'John 3:16 (KJV)' && card.due === '2026-06-02' && card.step === 0, 'something kept today is ready tomorrow');
ok(R.newCard('b', 'question', ' ', 'x') === null && R.newCard('b', 'question', 'x', '') === null, 'a card with nothing on one side is not made');
ok(R.newCard('b', 'question', 'x'.repeat(9999), 'y'.repeat(9999)).front.length === R.FRONT_MAX, 'and one cannot grow without end');

let c = card;
let day = card.due;
const waits = [];
for (let i = 0; i < 9; i += 1) { c = R.afterReview(c, 'yes', day); waits.push((Date.parse(c.due) - Date.parse(day)) / 864e5); day = c.due; }
ok(waits.join() === '3,7,14,30,60,120,120,120,120', `remembered each time, it waits longer each time (${waits.join(', ')} days)`);
const known = { ...card, step: 4 };
ok(R.afterReview(known, 'not-yet', '2026-06-10').due === '2026-06-11' && R.afterReview(known, 'not-yet', '2026-06-10').step === 0, 'not remembered, it comes back tomorrow and starts again');
ok(R.afterReview(known, 'almost', '2026-06-10').step === 4 && R.afterReview(known, 'almost', '2026-06-10').due === '2026-07-10', 'almost, it waits as long as last time');
ok(R.afterReview({ ...card, due: '2026-01-01' }, 'yes', '2026-06-10').due === '2026-06-13', 'after months away it is counted from today, so nothing piles up');
ok(['not-yet', 'almost', 'yes'].every((h) => R.dayAfter('2026-06-10', R.waitAfter(known, h)) === R.afterReview(known, h, '2026-06-10').due), 'what a button says is what happens');

const many = [{ ...card, id: 'x', due: '2026-06-03' }, { ...card, id: 'y', due: '2026-06-01' }, { ...card, id: 'z', due: '2026-07-01' }];
ok(R.readyOn(many, '2026-06-03').map((k) => k.id).join() === 'y,x' && R.nextDay(many, '2026-06-03') === '2026-07-01', 'the longest waiting comes first, and tomorrow\'s is not shown today');

// --- Read back from the room ------------------------------------------------
ok([null, 3, 'x', {}, { id: 'a' }, { ...card, due: 'soon' }, { ...card, front: 5 }].every((v) => R.asCard(v) === null), 'something that is not a card is passed over');
ok(R.asCard({ ...card, step: 99 }).step === R.WAITS.length - 1 && R.asCard({ ...card, step: -3 }).step === 0 && R.asCard({ ...card, step: 'x' }).step === 0, 'and a step that does not exist is brought back to one that does');

// --- Two devices ------------------------------------------------------------
{
  const workspace = fs.readFileSync(path.join(root, 'lib/study/workspace.ts'), 'utf8');
  ok(/this\._cards = this\.doc\.getMap\('review'\)/.test(workspace) && /keepCard\(card: ReviewCard\) \{ this\._cards\.set\(card\.id, \{ \.\.\.card \}\); \}/.test(workspace),
    'each card is an entry of its own in the room\'s own document');
  const phone = new Y.Doc(); const laptop = new Y.Doc();
  const put = (doc, k) => doc.getMap('review').set(k.id, { ...k });
  put(phone, { ...card, id: 'one' }); put(phone, { ...card, id: 'two' });
  Y.applyUpdate(laptop, Y.encodeStateAsUpdate(phone));
  put(phone, R.afterReview({ ...card, id: 'one' }, 'yes', '2026-06-02'));   // reviewed on the phone, no signal
  put(laptop, { ...card, id: 'three' }); laptop.getMap('review').delete('two'); // on the laptop meanwhile
  Y.applyUpdate(laptop, Y.encodeStateAsUpdate(phone)); Y.applyUpdate(phone, Y.encodeStateAsUpdate(laptop));
  const read = (doc) => JSON.stringify([...doc.getMap('review').values()].map(R.asCard).sort((a, b) => a.id.localeCompare(b.id)));
  const got = JSON.parse(read(phone));
  ok(read(phone) === read(laptop) && got.map((k) => k.id).join() === 'one,three' && got[0].step === 1, 'a card reviewed on one device and one added on another both survive');
}

// --- Private, and without pressure ------------------------------------------
{
  const strip = (f) => fs.readFileSync(path.join(root, f), 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, '');
  const screens = strip('components/study/StudyReview.tsx') + strip('components/study/StudyAsk.tsx') + strip('components/study/StudyMemory.tsx') + strip('lib/study/review.ts') + strip('lib/study/cover.ts');
  ok(!/supabase|fetch\(|sendBeacon|localStorage|\bdb\(/i.test(screens), 'nothing here talks to a server or keeps a second copy of its own');
  ok(!/streak|score|overdue|missed|in a row|%\s*correct/i.test(screens), 'and nothing counts, scores or scolds');
}

console.log(bad ? `\nRESULT: ${bad} FAILURE(S)` : '\nRESULT: ALL OK');
process.exit(bad ? 1 : 0);
