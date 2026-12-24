// One thing I will do this week, told to the person you walk with (lib/one-thing.ts).
//   node tests/one-thing-is-told-to-somebody.mjs
import { build } from 'esbuild';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

let bad = 0;
const ok = (c, m) => { if (!c) bad += 1; console.log(`${c ? 'OK   ' : 'FAIL '} ${m}`); };
const read = (p) => readFileSync(p, 'utf8');
const code = (p) => read(p).replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
const dir = mkdtempSync(join(tmpdir(), 'one-thing-'));
const load = async (entry) => {
  const out = join(dir, `${entry.replace(/\W/g, '_')}.mjs`);
  await build({ entryPoints: [entry], bundle: true, platform: 'node', format: 'esm', outfile: out, logLevel: 'error', alias: { '@': resolve('.') } });
  return import(pathToFileURL(out).href);
};
// Bundled here rather than imported: React is in the app's own folder.
const loadDrafts = async () => {
  const out = join(dir, 'drafts.mjs');
  await build({ entryPoints: ['lib/drafts.ts'], bundle: true, platform: 'node', format: 'cjs', outfile: out.replace('.mjs', '.cjs'), logLevel: 'error', alias: { '@': resolve('.') } });
  return import(pathToFileURL(out.replace('.mjs', '.cjs')).href).then((x) => x.default ?? x);
};
const t = await load('lib/one-thing.ts');
const m = { chapter: 3, from: 1, to: 17 };
const theirs = t.oneThing(m, '  Read it to my sister ', 'ds');
const guides = t.oneThing(m, 'Visit my brother', 'dm');
ok(theirs.includes('John 3:1-17') && theirs.includes('\nRead it to my sister\n') && /Will you ask me how it went/.test(theirs), 'an Explorer says their one thing and asks to be asked');
ok(/Ask me how it went/.test(guides) && /you would like to try too\?/.test(guides), 'a Guide makes one too, and invites rather than sets');
ok(!/\b(must|should|promise|report|streak|score|missed)\b/i.test(theirs + guides), 'and neither sounds like being checked on');
ok(t.oneThing(m, 'x'.repeat(4000), 'dm').length < 4000 && t.oneQuestion(m, 'x'.repeat(4000)).length < 4000, 'the longest answer still fits in one message');

const room = code('components/study/StudyGuided.tsx');
ok(/addToDraft\(key, words\)/.test(room) && !/sendMessage|\.insert\(|\.rpc\(|fetch\(/.test(room + code('lib/one-thing.ts')), 'nothing is sent: the words go in the message box');
ok(/draftKey\(p\.pairingId, me\)/.test(room), 'under the name of the person who wrote them');
ok(/if \(!finished\) return undefined;[\s\S]{0,120}companions\(\)/.test(room), 'who they talk with is asked for only at the end');

// --- the draft: added under what was there, once
const kept = new Map();
globalThis.window = { localStorage: { getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, v), removeItem: (k) => kept.delete(k) }, dispatchEvent: () => true };
globalThis.CustomEvent ??= class { constructor(type, init) { this.type = type; this.detail = init?.detail; } };
const d = await loadDrafts();
d.addToDraft('p:me', 'One'); d.addToDraft('p:me', 'Two'); d.addToDraft('p:me', 'Two');
ok(kept.get('hb-draft:p:me') === 'One\n\nTwo', 'words already begun are kept, and the same words never go in twice');

const dock = code('components/talk/Dock.tsx');
ok(/if \(!above\) remember\(true\)/.test(dock), 'a chat opened above the Study Room does not follow somebody to the next page');
ok(/dataset\.talkOver = covers \? 'all'/.test(dock) && /!pageStep\.current \|\| talkCovers\(\)/.test(code('components/study/StudyRoomEditor.tsx')), 'and Back puts away the chat before the room');
console.log(bad ? `RESULT: FAIL (${bad})` : 'RESULT: PASS');
process.exit(bad ? 1 : 0);
