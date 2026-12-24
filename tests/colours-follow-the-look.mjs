// Words that say something in colour, and the page about safety.
//
// 24 December 2026. "Overdue", "unread" and the track names were one fixed
// colour each and could not be read on a dark card (2.3:1); welcome cards stayed
// Classic's navy under every look. Now they follow the look, and this keeps it so.
//
//   node tests/colours-follow-the-look.mjs

import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

let bad = 0;
const ok = (c, m) => { if (!c) bad += 1; console.log(`${c ? 'OK   ' : 'FAIL '} ${m}`); };
const read = (f) => readFileSync(f, 'utf8');
const lum = (h) => [0, 2, 4].map((i) => parseInt(h.slice(1).slice(i, i + 2), 16) / 255)
  .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
// Two colours mixed, the first at `p` parts of 1.
const mix = (a, b, p) => `#${[1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * p + parseInt(b.slice(i, i + 2), 16) * (1 - p)).toString(16).padStart(2, '0')).join('')}`;

const css = read('app/globals.css');
const inks = Object.fromEntries([...css.matchAll(/\.ink-(\w+) \{ color: light-dark\((#\w{6}), (#\w{6})\); \}/g)].map((m) => [m[1], [m[2], m[3]]]));
ok(Object.keys(inks).sort().join() === 'alert,info,wait', 'three colours that say something, each for a light look and a dark one');

const looks = readdirSync('app/themes').map((f) => [f.replace('.css', ''), read(join('app/themes', f))]).filter(([, s]) => /--look-panel:/.test(s));
looks.push(['classic', '--look-panel: #ffffff; --look-inset: #f3f4f6; --look-header: #1e2a4a; color-scheme: light;']);
ok(looks.length >= 10, `${looks.length} looks are measured`);
const hex = (s, name) => (s.match(new RegExp(`--look-${name}: (#[0-9a-f]{6})`, 'i')) ?? [])[1];
for (const [look, s] of looks) {
  const dark = /color-scheme: dark/.test(s) ? 1 : 0;
  const low = Object.entries(inks).flatMap(([name, pair]) => ['panel', 'inset'].filter((g) => hex(s, g)).map((g) => [contrast(pair[dark], mix(pair[dark], hex(s, g), 0.09)), `${name} on ${g}`])).sort((a, b) => a[0] - b[0])[0];
  ok(low[0] >= 4.5, `${look}: the faintest is ${low[1]}, ${low[0].toFixed(1)}:1`);
  const end = mix(hex(s, 'header'), '#3f6fc4', 0.8);
  // The palest place words sit on a welcome card: its far corner, under a tenth of white.
  const on = mix('#ffffff', end, 0.1);
  ok(contrast(mix('#ffffff', on, 0.9), on) >= 4.5, `${look}: white can be read all over a welcome card`);
}

const files = (dir) => readdirSync(dir, { recursive: true, withFileTypes: true }).filter((d) => d.isFile() && d.name.endsWith('.tsx')).map((d) => join(d.parentPath ?? d.path, d.name));
const fixed = [...files('app'), ...files('components')].filter((f) => /style=\{\{\s*color:[^}]*(#DC2626|#B45309|#9AA3B2|#EA7C1F)/i.test(read(f)));
ok(fixed.length === 0, `no words are given one of the old fixed colours${fixed.length ? `: ${fixed}` : ''}`);

// --- the page about safety says what the longer documents say
const safety = read('app/safety/page.tsx');
const faq = read('lib/faq.ts');
ok(/not end to end/.test(safety) && /not end-to-end encrypted/.test(faq), 'it says messages are not end-to-end encrypted, as the questions do');
ok(/No app can promise/.test(safety) && !/100%|unhackable|completely (safe|secure)|bank.?(level|grade)/i.test(safety), 'and promises nothing no app can keep');
for (const f of ['app/page.tsx', 'app/login/page.tsx', 'app/faq/page.tsx', 'app/privacy/page.tsx', 'components/live/DoorPages.tsx']) ok(read(f).includes('href="/safety"'), `${f} leads to it`);

console.log(bad ? `\n${bad} failed.` : '\nColours follow the look, and the safety page is honest.');
process.exit(bad ? 1 : 0);
