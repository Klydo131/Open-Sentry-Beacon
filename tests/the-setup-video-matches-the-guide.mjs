// The setup videos say what the written guides say.
//
// WHY. A video cannot be searched, so a step that changed in a guide would go
// on being taught wrongly with nothing failing. Every command, message and file
// a video shows must be in the guide it follows, and the captions beside it
// must be the ones its script would make today.
//
//   node tests/the-setup-video-matches-the-guide.mjs

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { scenes as byHand } from '../docs/video/build-your-own.mjs';
import { scenes as withAi } from '../docs/video/build-with-ai.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
let bad = 0;
const ok = (cond, msg) => { console.log(`${cond ? 'OK  ' : 'FAIL'}  ${msg}`); if (!cond) bad++; };

// The one done by hand follows START-HERE.md. A placeholder is written
// differently in each: compare what surrounds it.
const plain = (s) => s.replace(/<[^>]*>|YOUR_PROJECT_REF/g, '*');
const guide = plain(read('docs/START-HERE.md'));
const commands = byHand.flatMap((s) => (s.term ?? []).flatMap((t) => t.cmd ?? []));
ok(commands.length >= 8, `the video shows its commands (${commands.length})`);
for (const c of commands) ok(guide.includes(plain(c)), `the guide has: ${c}`);
const hand = JSON.stringify(byHand);
for (const name of ['BREVO_API_KEY', 'BREVO_SENDER', 'SITE_URL', 'Auto Confirm User', 'Session pooler']) {
  ok(hand.includes(name) && guide.replace(/\s+/g, ' ').includes(name), `both name ${name}`);
}
ok(hand.includes('01_make_me_the_first_director.sql')
  && fs.existsSync(path.join(root, 'supabase/seed/01_make_me_the_first_director.sql')), 'the first Director’s file exists');

// The one done with AI: every message is in its guide, word for word.
const flat = (s) => s.replace(/^> ?/gm, '').replace(/`/g, '').replace(/\s+/g, ' ');
const aiGuide = flat(read('docs/AI-SETUP-GUIDE.md'));
const messages = withAi.flatMap((s) => (s.chat ?? []).flatMap((m) => m.you ?? []));
ok(messages.length >= 9, `the AI video shows its messages (${messages.length})`);
for (const m of messages) ok(aiGuide.includes(m), `the AI guide has: ${m.slice(0, 60)}`);
ok(/Never put a password or a key in the chat/.test(JSON.stringify(withAi)), 'the AI video says to keep keys out of the chat');
ok(guide.includes('### Step 4') && /first (Director|Executive)|yourself/i.test(guide.split('### Step 4')[1].slice(0, 200)), 'Part 3, Step 4 is still the first Director');

for (const [name, scenes] of [['build-your-own', byHand], ['build-with-ai', withAi]]) {
  const shown = JSON.stringify(scenes);
  for (const file of [...new Set(shown.match(/docs\/[A-Z-]+\.md/g))]) ok(fs.existsSync(path.join(root, file)), `${name}: ${file} exists`);
  // Nothing that could be somebody's own key or project.
  ok(!/eyJ[\w-]{10}|sb_(secret|publishable)_\w|xkeysib-\w|\b[a-z]{20}\b/.test(shown), `${name}: no real key or project address in it`);
  const said = scenes.flatMap((s) => s.lines.map((l) => l.cap));
  const made = read(`docs/video/${name}.srt`).trim().split(/\r?\n\r?\n/).map((c) => c.split(/\r?\n/).slice(2).join(' '));
  ok(JSON.stringify(said) === JSON.stringify(made), `${name}: the captions were made from this script (node docs/video/make.mjs ${name})`);
  const steps = scenes.flatMap((s) => s.step ?? []);
  ok(steps.every((n, i) => n === i + 1), `${name}: the steps count up from 1 (${steps.join(', ')})`);
  for (const f of ['mp4', 'jpg']) ok(fs.statSync(path.join(root, `docs/video/${name}.${f}`), { throwIfNoEntry: false })?.size > 10_000, `${name}.${f} is there`);
}

// Whoever needs their Guide comes first on the list, so a film or a picture
// that opens "the first person" and then looks for one by name stops working.
for (const f of ['docs/video/make.mjs', 'scripts/screenshots.mjs', 'scripts/guide-shots.mjs', 'scripts/walkthrough-shots.mjs', 'scripts/complete-guide-shots.mjs']) {
  ok(!/seeker-card"\]['"`]\)\s*\.first\(\)/.test(read(f)), `${f}: opens a person by name, not whoever is first`);
}

if (bad) { console.error(`\n${bad} check(s) failed.`); process.exit(1); }
console.log('\nThe setup videos match the guides.');
