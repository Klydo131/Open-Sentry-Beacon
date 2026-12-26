// The small things a person notices without knowing why, and one large one.
//
//   node tests/the-small-things-hold.mjs
//
// The pictures of it are tests/e2e/small-things-line-up.js (every size of
// screen); who may write to a pairing is the database's, and is proved by
// supabase/tests/an-ended-pairing-is-read-only.sql. This is the part a source
// file can hold, so it cannot slip between full runs.

import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

let bad = 0;
const ok = (c, m) => { if (!c) bad += 1; console.log(`${c ? 'OK ' : 'BAD'} ${m}`); };
const read = (f) => readFileSync(f, 'utf8');
const walk = (dir) => readdirSync(dir).flatMap((n) => {
  const p = join(dir, n);
  return statSync(p).isDirectory() ? walk(p) : /\.tsx$/.test(n) ? [p] : [];
});
const screens = [...walk('app'), ...walk('components')];

// Words that can be read.
const faint = screens.filter((f) => /text-gray-400\b/.test(read(f)));
ok(faint.length === 0, `no words in the faintest grey, 2.5:1 on white (${faint.join(', ')})`);
const css = read('app/globals.css');
ok(/::placeholder \{\s*color: #6b7280;\s*opacity: 1;/.test(css), 'a hint in an empty box is dark enough to read');
ok(/inkOn\(s\.color\)/.test(read('app/dm/page.tsx')), "the number on a stage's colour takes the ink that reads on it");
for (const look of ['focus', 'aero-dark']) {
  ok(new RegExp(`"${look}"\\] \\.bg-red-600\\.text-white`).test(read(`app/themes/${look}.css`)), `${look}: a red count is white on red`);
}

// Things that can be pressed, and are the shape they mean to be.
ok(/\.tap-sm\.w-11 \{\s*width: 44px;/.test(css), 'a 44px icon button is as wide as it is high');
ok(/\.tap-link,\s*\.compact-ui a\.tap-link \{[^}]*min-height: 44px;/.test(css), 'a link on its own line is a thumb high, in the drawer too');
ok(/max-sm:w-4/.test(read('components/DeskDrawer.tsx')), "on a phone the desk's tab is as wide as the page's margin");

// One mark for the sample church.
ok(screens.every((f) => !/DEMO · sample/.test(read(f))) && /data-tutorial-bar/.test(read('components/TutorialBar.tsx')),
   'the sample church is named by its bar, and by nothing over the page');

// An ended pairing.
const sql = read('supabase/migrations/20261225120000_an_ended_pairing_is_read_only.sql');
for (const t of ['messages', 'message_reactions', 'pairing_media', 'meetings', 'lesson_assignments']) {
  ok(new RegExp(`only_while_walking before insert[^;]* on public\\.${t}\\b`).test(sql), `${t}: nothing new once a pairing has ended`);
}
ok(read('scripts/fresh-install.sh').includes('an-ended-pairing-is-read-only.sql'), 'the database proof runs on every fresh install');

console.log(bad === 0 ? '\nRESULT: ALL OK' : `\nRESULT: ${bad} FAILURE(S)`);
process.exit(bad === 0 ? 0 : 1);
