// AFFiNE's bars can be drawn again after a selection.
//
// WHY. AFFiNE redraws a bar by turning a flag off and on inside one batch
// (ToolbarFlags.refresh). @preact/signals-core 1.14.0 began to skip exactly
// that ("A --> B --> A"), so a word double-clicked on another line had no Bold,
// Italic or Link. AFFiNE asks only for ^1.8.0, so npm took the newer one and
// nothing said so. package.json holds it at 1.13.0, the last that redraws.
//
// TO MOVE THE PIN: raise it, run this, and run the walk
// tests/e2e/the-bar-over-a-selection-is-on-top.js. Both must pass.
//
//   node tests/the-editor-redraws-its-bar.mjs

import fs from 'node:fs';
import { batch, effect, signal } from '@preact/signals-core';

let bad = 0;
const ok = (cond, msg) => { console.log(`${cond ? 'OK  ' : 'FAIL'}  ${msg}`); if (!cond) bad++; };

const flag = signal(1);
let drawn = 0;
effect(() => { void flag.value; drawn++; });
batch(() => { flag.value = 0; flag.value = 1; });
ok(drawn === 2, `off and on in one batch draws again (drawn ${drawn} times, 2 expected)`);

// One copy, or AFFiNE could be using another than the one tried above.
const lock = JSON.parse(fs.readFileSync(new URL('../package-lock.json', import.meta.url), 'utf8'));
const copies = Object.entries(lock.packages).filter(([p]) => p.endsWith('node_modules/@preact/signals-core'));
ok(copies.length === 1, `there is one copy of it (${copies.map(([, v]) => v.version).join(', ')})`);

if (bad) { console.error(`\n${bad} check(s) failed.`); process.exit(1); }
console.log('\nThe editor can redraw its bars.');
