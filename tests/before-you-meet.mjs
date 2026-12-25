// "Before you meet", "Call instead?", and a message that met no signal
// (lib/before-you-meet.ts, components/CallInstead.tsx, lib/unsent.ts).
//
//   node tests/before-you-meet.mjs

import { build } from 'esbuild';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

let bad = 0;
const ok = (c, m) => { if (!c) bad += 1; console.log(`${c ? 'OK ' : 'BAD'} ${m}`); };
const src = (f) => readFileSync(f, 'utf8');
const dir = mkdtempSync(join(tmpdir(), 'meet-'));
const load = async (entry) => {
  const out = join(dir, `${entry.replace(/\W/g, '_')}.mjs`);
  await build({ entryPoints: [entry], bundle: true, platform: 'node', format: 'esm', outfile: out, logLevel: 'error', alias: { '@': resolve('.') }, external: ['react'] });
  return import(pathToFileURL(out).href);
};
// Next to the project's own packages, so React is found.
const near = async (entry) => {
  const out = resolve('node_modules/.cache', `${entry.replace(/\W/g, '_')}.mjs`);
  await build({ entryPoints: [entry], bundle: true, platform: 'node', format: 'esm', outfile: out, logLevel: 'error', alias: { '@': resolve('.') }, external: ['react'] });
  return import(pathToFileURL(out).href);
};
const { beforeYouMeet, justMet, tryTitle, nextLesson } = await load('lib/before-you-meet.ts');

const now = Date.UTC(2026, 11, 25, 12);
const at = (h) => new Date(now + h * 3_600_000).toISOString();
const none = { name: 'Grace Lim', notes: [], prayers: [], followUps: [], meetings: [] };
const get = (f, n = now) => beforeYouMeet({ ...none, ...f }, n);
const f = (id, title, h = -24, more = {}) => ({ id, title, created_at: at(h), ...more });

// ---- What is read -----------------------------------------------------------
ok(get({ notes: [{ body: 'old', created_at: at(-90) }, { body: 'new', created_at: at(-2) }] }).note.body === 'new', 'the last note is the one shown');
ok(get({}).note === null && get({}).trying === null && get({}).prayers.length === 0, 'a new pair has nothing invented for it');
const P = (body, status, h) => ({ body, status, created_at: at(h) });
ok(JSON.stringify(get({ prayers: [P('a', 'open', -9), P('b', 'answered', -1), P('c', 'praying', -3), P('d', 'open', -5)] }).prayers) === '["c","d"]', 'the two newest prayers still open, and never an answered one');
const T = tryTitle('  read Psalm 23   at breakfast. ');
ok(T === 'They will try: read Psalm 23 at breakfast.' && tryTitle('   ') === '' && tryTitle('x'.repeat(900)).length < 200, 'what they will try is kept in plain words, and nothing when nothing was said');
const tried = get({ followUps: [f('1', T), f('2', 'Call about his mother', -1), f('3', tryTitle('older'), -200)] });
ok(tried.trying?.id === '1' && tried.trying.what === 'read Psalm 23 at breakfast.', 'the newest thing they chose is asked about, and an ordinary reminder is not');
ok(/^Hi Grace, .*“read Psalm 23 at breakfast”\. How has it been\?$/.test(tried.ask), 'in their own words, as a question');
ok(get({ followUps: [f('1', T, -24, { done_at: at(-1) })] }).trying === null, 'and once talked about it is not asked again');

// ---- What must never leave the note ------------------------------------------
const secret = get({ notes: [{ body: 'PRIVATE-NOTE', created_at: at(-1) }], prayers: [P('PRIVATE-PRAYER', 'open', -1)], followUps: [f('2', 'PRIVATE-REMINDER')] });
ok(!/PRIVATE/.test(secret.ask) && /prayer/.test(secret.ask), 'a private note, a prayer and a reminder are never put in a message');
ok([get({}), get({ meetings: [{ startsAt: at(-200), status: 'done' }] }), secret, tried].every((x) => x.ask.endsWith('?') && (x.ask.match(/\?/g) ?? []).length === 1), 'there is always one question, and only one');

// ---- When the two questions open ----------------------------------------------
const met = (h, status) => justMet([{ startsAt: at(h), status }], now);
ok(met(-2, 'confirmed') && met(-40, 'done'), 'after a time together the two questions come first');
ok(!met(3, 'confirmed') && !met(-0.2, 'confirmed') && !met(-100, 'done') && !met(-2, 'cancelled') && !met(-2, 'missed') && !met(-2, 'proposed'), 'not before it, not days later, and not for one that did not happen');

// ---- The next lesson ------------------------------------------------------------
const L = (id, series_id) => ({ id, series_id });
const all = [L('a1', 'a'), L('a2', 'a'), L('b1', 'b'), L('b2', 'b')];
ok(nextLesson(all, new Set())?.id === 'a1' && nextLesson(all, new Set(['b1']))?.id === 'b2' && nextLesson(all, new Set(['a1', 'a2', 'b1', 'b2'])) === null, 'the series they have begun goes on before another starts');

// ---- The Scripture, word for word -------------------------------------------------
const book = { James: 'JAS', Galatians: 'GAL', Colossians: 'COL', Romans: 'ROM' };
const plain = (s) => s.replace(/<[^>]+>|[¶[\]]/g, ' ').toLowerCase().replace(/[’']/g, '').replace(/[^a-z]+/g, ' ').trim();
const seen = new Map();
for (let w = 0; w < 8; w += 1) { const { verse } = get({}, now + w * 7 * 86_400_000); seen.set(verse.where, verse.words); }
ok(seen.size === 4, 'a different line each week');
for (const [where, words] of seen) {
  const code = book[where.split(' ')[0]];
  const text = code && src(`public/bible/kjv/${code}.json`);
  ok(!!text && plain(JSON.stringify(JSON.parse(text))).includes(plain(words)), `${where} is the King James Version, word for word`);
}

// ---- It stays the Guide's ------------------------------------------------------------
const panel = src('components/BeforeYouMeetPanel.tsx');
const liveHalf = src('components/live/LiveBeforeYouMeet.tsx');
ok(!/sendMessage/.test(panel + liveHalf) && /beginDraft\(key, about\.ask\)/.test(panel), 'the question is put in the box, never sent');
ok(/f\.owner_id === me/.test(liveHalf) && /isExplorersOwn/.test(liveHalf) && /n\.author_id === me/.test(src('components/DemoBeforeYouMeet.tsx')), 'each half reads only this Guide\u2019s own notes and reminders');
ok(!/BeforeYouMeet/.test(src('components/live/ExplorerPage.tsx')) && !/BeforeYouMeet/.test(src('components/live/AdminPage.tsx')), 'no Explorer\u2019s or leader\u2019s page has it');

// ---- A call is offered only where one could go through -------------------------------
const call = src('components/CallInstead.tsx');
ok(/!explorer\.birthday \|\| isMinor/.test(call) && /s\.available && s\.on && \(!child \|\| \(s\.minors && consent\)\)/.test(call), 'calls on, and for a minor or no birthday the second switch and consent too');
ok(/video: false/.test(call) && !/video: true/.test(call), 'and it is voice');

// ---- Not sent. Try again ----------------------------------------------------------------
const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
const { arrived, noSignal, readUnsent } = await near('lib/unsent.ts');
const msg = (sender_id, body, h) => ({ sender_id, body, created_at: at(h) });
const u = { body: 'On my way', after: at(-1) };
ok(arrived(u, 'me', [msg('me', 'On my way', 0)]), 'words that did arrive are not sent twice');
ok(!arrived(u, 'me', [msg('me', 'On my way', -5), msg('them', 'On my way', 0), msg('me', 'Another', 0)]), 'the same words said earlier, or by the other person, are not mistaken for them');
ok(noSignal(new Error('TypeError: Failed to fetch')) && noSignal(new Error('Load failed')) && !noSignal(new Error('new row violates row-level security policy')) && !noSignal(new Error('That message is too long.')), 'a refusal is not called a lost signal');
store.set('hb-draft:unsent:k', '[{"id":"1","body":"x","replyTo":null,"effect":null,"after":""},{"id":2},null]');
ok(readUnsent('k').length === 1 && readUnsent(null).length === 0, 'something broken in the store is left out');
store.set('hb-draft:unsent:k', '{nonsense');
ok(readUnsent('k').length === 0, 'and unreadable is empty');
ok(/'hb-draft:'/.test(src('lib/reading-place.ts')) && /PREFIX = 'hb-draft:unsent:'/.test(src('lib/unsent.ts')), 'signing out removes them with the drafts');
const talk = src('components/live/TalkSurface.tsx');
ok(/if \(!arrived\([\s\S]{0,90}live\.listMessages\(active\)\)\) await live\.sendMessage/.test(talk), 'the live chat looks before it sends again');
ok(/m\.pairing_id === active/.test(talk) && /last_at \?\? ''/.test(talk), 'and a thread that never loaded is not taken for an empty one');

// ---- Slower and faster --------------------------------------------------------------------
const voice = src('components/talk/ChatAttachment.tsx');
ok(/SPEEDS = \[1, 1\.5, 2, 0\.75\]/.test(voice) && /onPlay=\{\(event\) => \{ event\.currentTarget\.playbackRate = speed/.test(voice), 'a recording plays slower or faster, and keeps the speed when it starts');

console.log(bad ? `\n${bad} bad.` : '\nALL OK');
process.exit(bad ? 1 : 0);
