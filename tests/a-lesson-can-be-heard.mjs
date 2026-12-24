// Listen (lib/listen.ts, components/Listen.tsx), and small things a hand or a
// screen reader meets on every page.
//
//   node tests/a-lesson-can-be-heard.mjs

import { build } from 'esbuild';
import { mkdtempSync, readFileSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

let bad = 0;
const ok = (c, m) => { if (!c) bad += 1; console.log(`${c ? 'OK   ' : 'FAIL '} ${m}`); };
const read = (f) => readFileSync(f, 'utf8');
const out = join(mkdtempSync(join(tmpdir(), 'listen-')), 'listen.mjs');
await build({ entryPoints: ['lib/listen.ts'], bundle: true, platform: 'node', format: 'esm', outfile: out, logLevel: 'error', alias: { '@': resolve('.') } });
const { canTrustVoices, languageOf, voiceFor, piecesOf } = await import(pathToFileURL(out).href);

// --- only a voice on the device
const v = (lang, localService, more = {}) => ({ lang, localService, ...more });
ok(voiceFor([v('en-US', false, { default: true }), v('fil-PH', false)], 'en') === null, 'a voice that sends the words away is never used, even when it is the only one');
ok(voiceFor([v('en-US', false, { default: true }), v('en-GB', true)], 'en')?.lang === 'en-GB', 'nor when it is the browser\'s first choice');
ok(voiceFor([v('en-US', true), v('fil_PH', true)], 'fil')?.lang === 'fil_PH' && voiceFor([v('tl-PH', true)], 'fil')?.lang === 'tl-PH', 'Filipino is found under either of its names');
ok(voiceFor([v('en-US', true)], 'fil') === null, 'and is not read out by an English voice');
const phone = 'Mozilla/5.0 (Linux; Android 14; K) AppleWebKit/537.36 Chrome/143 Mobile Safari/537.36';
ok(!canTrustVoices(phone, 5) && !canTrustVoices('Mozilla/5.0 (X11; Linux x86_64) Chrome/143', 5), 'not offered on Android, where every voice is called local, nor there asking for the desktop site');
ok(canTrustVoices('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)', 5) && canTrustVoices('Mozilla/5.0 (Windows NT 10.0; Win64; x64)', 10) && canTrustVoices('Mozilla/5.0 (X11; Linux x86_64)', 0), 'but on an iPhone and on computers');
ok(read('components/Listen.tsx').includes('canTrustVoices(navigator.userAgent, navigator.maxTouchPoints)'), 'and the button asks first');

// --- which language
ok(languageOf('Ang Diyos ay pag-ibig, at siya ang nagmahal sa atin') === 'fil', 'a Tagalog lesson is known for one');
ok(languageOf('Come to me, all who are weary. Sa is one word.') === 'en' && languageOf('') === 'en', 'an English one with a Tagalog word in it stays English');

// --- what is said
const said = piecesOf('Rest', '**Come** to me.\r\n\r\n- a *quiet* place\n---\nSee https://example.org/a/long/address now');
ok(said[0] === 'Rest' && said.includes('Come to me.') && said.includes('a quiet place'), 'the title first, then the words without their marks');
ok(!said.some((s) => /\*|https?:|^-+$/.test(s)), 'no asterisk, line or web address is read out');
const long = piecesOf('t', `${'word '.repeat(200)}end.`);
ok(long.every((s) => s.length <= 180) && long.slice(1).join(' ') === `${'word '.repeat(200)}end.`, 'a long passage is cut into short pieces, with nothing lost');

const src = read('components/Listen.tsx').replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '');
ok(/voiceFor\(/.test(src) && !/fetch|supabase|getVoices\(\)\[/.test(src), 'the button takes its voice from there, and sends nothing');
for (const f of ['components/LiveStudies.tsx', 'components/MySeries.tsx', 'app/ds/page.tsx']) ok(read(f).includes('<Listen '), `${f}: a lesson can be heard where it is read`);

// --- small things on every page
const files = (dir) => readdirSync(dir, { recursive: true, withFileTypes: true }).filter((d) => d.isFile() && d.name.endsWith('.tsx')).map((d) => join(d.parentPath ?? d.path, d.name));
const all = [...files('components'), ...files('app')];
const flat = all.filter((f) => /h-6 w-11 shrink-0 rounded-full transition-colors(?! before:absolute)/.test(read(f)));
ok(flat.length === 0, `every drawn switch is pressed on more than its own small shape${flat.length ? `: ${flat}` : ''}`);
const title = read('components/RoomTitle.tsx');
ok(read('app/layout.tsx').includes('<RoomTitle />') && !/profile|display_name|useDemo|useLiveSession/.test(title.replace(/\/\/.*$/gm, '').replace(/profile: 'Profile'/, '')), 'the tab names the room, and never a person');

console.log(bad ? `\n${bad} failed.` : '\nA lesson can be heard.');
process.exit(bad ? 1 : 0);
