// Learning to play, in the Music room: the lessons, the hymns, the games and
// the rules that say whether a note was right. Asked for on 22 December 2026.
//
// Plays whole pieces through the rules with no browser and no sound, and
// checks every lesson and hymn adds up. tests/e2e/practice.js walks the same
// screens in a browser.
//
//   node tests/practice.mjs

import { build } from 'esbuild';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
const code = (p) => read(p).replace(/\{\/\*[\s\S]*?\*\/\}|\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, '');
let bad = 0;
const ok = (cond, msg) => { console.log(`${cond ? 'OK  ' : 'FAIL'}  ${msg}`); if (!cond) bad++; };

const out = fs.mkdtempSync(path.join(os.tmpdir(), 'beacon-practice-'));
const file = path.join(out, 'p.mjs');
await build({
  stdin: { contents: ['practice', 'timing', 'sheet-map', 'tunes', 'lessons', 'hymns', 'games', 'musicxml', 'band', 'play', 'today'].map((e) => `export * from './lib/music/${e}';`).join('\n'), resolveDir: root, loader: 'ts' },
  alias: { '@': root }, outfile: file, bundle: true, format: 'esm', platform: 'node', target: 'es2022', logLevel: 'silent',
});
const M = await import(pathToFileURL(file).href);

/** Enough of an XML parser for what musicXmlOf writes. */
function tree(xml) {
  const top = { name: '', attrs: {}, kids: [], text: '' };
  const stack = [top];
  for (const m of xml.replace(/<\?[^>]*\?>/g, '').matchAll(/<(\/?)([\w-]+)([^>]*?)(\/?)>|([^<]+)/g)) {
    const here = stack[stack.length - 1];
    if (m[5]) { for (const s of stack) s.text += m[5].replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&'); continue; }
    if (m[1]) { stack.pop(); continue; }
    const attrs = Object.fromEntries([...m[3].matchAll(/([\w-]+)="([^"]*)"/g)].map((a) => [a[1], a[2]]));
    const node = { name: m[2], attr: (n) => attrs[n] ?? null, kids: [], text: '' };
    here.kids.push(node);
    if (!m[4]) stack.push(node);
  }
  return top.kids[0];
}
const scoreOf = (tune) => M.readScore(tree(M.musicXmlOf(tune)));

// ---------------------------------------------------------------------------
// 1. EVERY LESSON AND HYMN
// ---------------------------------------------------------------------------
const lessons = M.BOOKS.flatMap((b) => b.lessons);
const all = [...lessons, ...M.HYMNS];
{
  ok(new Set(all.map((t) => t.id)).size === all.length && all.every((t) => /^[a-z0-9-]+$/.test(t.id)), `${lessons.length} lessons and ${M.HYMNS.length} hymns, each kept under a name of its own`);
  const wrong = [];
  for (const t of all) {
    const voices = [...(t.right ?? []), ...(t.left ?? [])];
    let parsed;
    try { parsed = voices.map(M.parseVoice); } catch (e) { wrong.push(`${t.id}: ${e.message}`); continue; }
    if (voices.length !== t.names.length) wrong.push(`${t.id}: ${voices.length} voices, ${t.names.length} names`);
    const full = (t.beats[0] * 4) / t.beats[1];
    const count = parsed[0].length;
    parsed.forEach((bars, v) => {
      if (bars.length !== count) wrong.push(`${t.id}: voice ${v + 1} has ${bars.length} bars, not ${count}`);
      bars.forEach((b, i) => {
        const len = M.barLength(b);
        const first = M.barLength(parsed[0][i] ?? []);
        if (Math.abs(len - first) > 1e-6) wrong.push(`${t.id} bar ${i + 1}: ${t.names[v]} has ${len} beats, the top line ${first}`);
        if (len > full + 1e-6) wrong.push(`${t.id} bar ${i + 1}: ${len} beats in a bar of ${full}`);
        if (t.teaches && len < full - 1e-6) wrong.push(`${t.id} bar ${i + 1}: a lesson has no short bars, and this one is ${len}`);
        // In a hymn, short only at the start, at the end, or where two halves of a bar meet at a line's end.
        if (len < full - 1e-6 && i > 0 && i < count - 1
          && Math.abs(len + M.barLength(bars[i + 1]) - full) > 1e-6 && Math.abs(len + M.barLength(bars[i - 1]) - full) > 1e-6) wrong.push(`${t.id} bar ${i + 1}: only ${len} beats`);
      });
    });
    if (t.words) {
      const notes = parsed[0].flat().filter((n) => n.pitches.length).length;
      const words = t.words.split(/\s+/).length;
      if (words !== notes) wrong.push(`${t.id}: ${words} syllables for ${notes} notes`);
    }
  }
  ok(wrong.length === 0, `every bar of every voice adds up, and the words fit the notes${wrong.length ? `:\n      ${wrong.join('\n      ')}` : ''}`);

  const lost = [];
  for (const t of all) {
    const s = scoreOf(t);
    const want = [...(t.right ?? []), ...(t.left ?? [])].map((v) => {
      const notes = [];
      let at = 0;
      let tied = [];
      for (const n of M.parseVoice(v).flat()) {
        const midis = n.pitches.map((p) => ({ C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 })[p.step] + p.alter + 12 * (p.octave + 1)).sort((a, b) => b - a);
        for (const m of midis) { const open = tied.find((x) => x.m === m); if (open) open.n[2] += n.length; else notes.push([at, m, n.length]); }
        tied = n.tied ? midis.map((m) => ({ m, n: tied.find((x) => x.m === m)?.n ?? notes.findLast((x) => x[1] === m) })) : [];
        at += n.length;
      }
      return notes.map(([a, m, l]) => `${a.toFixed(2)}:${m}/${l.toFixed(2)}`).join(' ');
    });
    const got = s.lines.map((l) => l.notes.map((n) => `${n.start.toFixed(2)}:${n.midi}/${n.length.toFixed(2)}`).join(' '));
    if (got.length !== want.length || got.some((g, i) => g !== want[i])) lost.push(t.id);
    if (s.tempo !== t.tempo || s.time?.beats !== t.beats[0]) lost.push(`${t.id} (time)`);
  }
  ok(lost.length === 0, `each reads back from its MusicXML note for note${lost.length ? `: not ${lost.join(', ')}` : ''}`);
  const out5 = M.BOOKS[0].lessons.filter((l) => l.id !== 'first-buns').some((l) => M.parseVoice(l.right[0]).flat().some((n) => n.pitches.some((p) => p.alter)));
  ok(!out5 && lessons.every((l) => l.teaches.length > 30 && l.teaches.length < 200), 'the first book is white keys only, and each lesson says one thing in a sentence or two');
  const amazing = scoreOf(M.HYMNS.find((h) => h.title === 'Amazing Grace'));
  const tune = amazing.lines[0].notes;
  ok(tune.slice(0, 7).map((n) => n.midi).join(' ') === '62 67 71 67 71 69 67' && tune[1].lyric === 'maz', 'Amazing Grace begins as it is sung, its words under its notes');
}

// ---------------------------------------------------------------------------
// 2. LEARN waits, PLAY judges
// ---------------------------------------------------------------------------
const star = scoreOf(lessons.find((l) => l.id === 'hands-star'));
{
  const both = M.usualParts(star);
  const steps = M.stepsOf(star, both);
  ok(both.length === 2 && steps[0].notes.length === 2 && steps[1].notes.length === 1, 'both hands are played, and notes at one moment are one step');
  const l = new M.Learner(steps);
  ok(l.press(61) === 'wrong' && l.wanted.length === 2, 'a wrong key is wrong, and the music waits');
  ok(l.press(60) === 'right' && l.wanted.join() === '48' && l.press(60) === 'right' && l.press(48) === 'moved', 'it moves on only when every note of the step has been played');
  while (!l.done) for (const m of l.wanted) l.press(m);
  ok(l.score === Math.round((100 * (steps.length - 1)) / steps.length), `one slip in ${steps.length} steps is ${l.score} out of 100`);

  const one = M.stepsOf(star, [both[0]]);
  ok(M.oneAtATime(one) && !M.oneAtATime(steps), 'the microphone is offered for one note at a time only');
  const h = new M.Learner(one);
  ok(h.hear(48, 1000) === 'moved' && h.hear(60, 1050) === 'nothing' && h.hear(60, 1400) === 'moved', 'a voice counts in its own octave, and one held note is not taken for two');
  ok(h.hear(61, 2000) === 'nothing', 'a note heard wrongly is never marked wrong');

  const perfect = new M.Judge(steps, 60);
  for (const s of steps) for (const n of s.notes) { perfect.pass(s.at); perfect.press(n.midi, s.at + 0.1); }
  perfect.pass(Infinity);
  ok(perfect.score === 100 && perfect.missed === 0, 'a tenth of a second late is in time: 100');
  const late = new M.Judge(steps, 60);
  late.pass(steps[0].at + 0.3);
  ok(late.missed === 2 && late.press(60, 0.3).kind === 'wrong', 'a third of a second late is missed');
  const mash = new M.Judge(one, 60);
  for (const n of one) for (let m = 55; m < 75; m++) mash.press(m, n.at);
  ok(mash.score === 0, 'pressing every key at once earns nothing');
  const silent = new M.Judge(one, 60);
  silent.pass(Infinity);
  ok(silent.score === 0 && silent.missed === one.length, 'playing nothing earns nothing');
  const fast = new M.Judge(one, 240);
  ok(fast.press(one[0].notes[0].midi, 0.8).kind === 'right', 'the quarter of a second is real time, whatever the speed');

  // A SPEAKER THAT IS LATE. Everything 0.2 s late, some a little more: those
  // past the quarter of a second would be missed if the lateness were not learned.
  const wobble = [0.18, 0.2, 0.19, 0.21, 0.28, 0.3, 0.27, 0.29];
  const far = new M.Judge(one, 60);
  one.forEach((x, i) => { far.pass(x.at + wobble[i % 8] - 0.01); far.press(x.notes[0].midi, x.at + wobble[i % 8]); });
  ok(far.missed === 0 && far.wrong === 0 && M.timingWords(far.timing)?.startsWith('Steady, a little after'), `a steady lateness, as a Bluetooth speaker makes, is learned and not marked wrong (${far.missed} missed)`);
  ok(M.timingWords(perfect.timing) !== null && M.timingWords({ n: 12, middle: 0.01, spread: 0.02 }) === 'Steady, and right on the beat.' && /moves about/.test(M.timingWords({ n: 12, middle: 0, spread: 0.1 })) && /ahead/.test(M.timingWords({ n: 12, middle: -0.1, spread: 0.02 })), 'the result says steady, early, late or unsteady');
  ok(M.timingWords({ n: 3, middle: 0.2, spread: 0.2 }) === null && M.tuneWords(Array(5).fill(-40)) === null, 'and says nothing from too few notes');
  const feel = new M.Feel();
  for (let i = 0; i < 20; i++) feel.add(0.24);
  ok(feel.centre === M.FEEL_MAX_S, 'but the beat never moves far to meet a player');
  ok(M.soundDelay({ outputLatency: 0.18, baseLatency: 0.01 }) === 0.18 && M.soundDelay({ baseLatency: 0.01 }) === 0.01 && M.soundDelay({}) === 0 && M.soundDelay({ outputLatency: NaN }) === 0 && M.soundDelay({ outputLatency: 9 }) === M.DELAY_MAX_S, 'the delay a browser gives is used, and nonsense is not');
  ok(Math.round(M.centsOff(47.8, 60)) === -20 && Math.round(M.centsOff(72.3, 60)) === 30, 'a voice is measured from its note in its own octave');
  ok(/in tune/.test(M.tuneWords(Array(40).fill(-10))) && /low/.test(M.tuneWords(Array(40).fill(-25))) && /high/.test(M.tuneWords(Array(40).fill(25))), 'and is told low, high or in tune');
}

// ---------------------------------------------------------------------------
// 3. BARS, BEATS, KEYS, RECORDS
// ---------------------------------------------------------------------------
{
  const s = M.barsStretch(star, 2, 3);
  ok(s.from === 4 && s.to === 12 && M.barsStretch(star, 99, -4).to === star.length, 'chosen bars are played whole, and nonsense gives bars that exist');
  ok(M.barAt(star, 0) === 1 && M.barAt(star, 4) === 2 && M.barAt(star, 11.9) === 3, 'a tap on the sheet knows its bar');
  const marks = [{ at: 0, midi: 60, kind: 'right' }, { at: 9, midi: 60, kind: 'missed' }, { at: 10, midi: 60, kind: 'wrong' }, { at: 1, midi: 60, kind: 'missed' }];
  ok(JSON.stringify(M.hardBars(star, marks)) === '{"first":3,"last":4}' && M.hardBars(star, marks.slice(0, 1)) === null, 'the worst bar is offered again with the one after it, and only when something went wrong');
  ok(M.beatOf({ beats: 6, beatType: 8 }) === 1.5 && M.beatOf({ beats: 3, beatType: 4 }) === 1 && M.countInOf({ beats: 3, beatType: 4 }) === 3, 'it counts in a bar, and six-eight in two');
  const k = M.keysFor(M.stepsOf(star, M.usualParts(star)));
  ok(k.low === 48 && k.high === 71 && k.low % 12 === 0, 'the keys shown run from a C to a B and hold every note');
  const dirty = M.cleanRecords({ ok: { best: 90, last: 80, times: 2 }, 'a b': { best: 1, last: 1, times: 1 }, high: { best: 900, last: 1, times: 1 }, none: null });
  ok(Object.keys(dirty).join() === 'ok' && Object.keys(M.cleanRecords([1])).length === 0, 'a record that is not one is not read back');
  const w = M.withResult(dirty, 'ok', 60).ok;
  ok(w.best === 90 && w.last === 60 && w.times === 3, 'the best score stays when the last is lower');
  ok([49, 50, 80, 95].map(M.starsFor).join() === '0,1,2,3', 'stars at 50, 80 and 95');
}

// ---------------------------------------------------------------------------
// 4. ON THE SHEET
// ---------------------------------------------------------------------------
{
  const map = {
    width: 200, height: 200,
    systems: [{ x0: 0, x1: 200, top: 0, bottom: 40 }, { x0: 0, x1: 200, top: 100, bottom: 140 }],
    places: [{ at: 0, x: 20, sys: 0 }, { at: 2, x: 120, sys: 0 }, { at: 4, x: 20, sys: 1 }],
    spots: [{ at: 0, to: 2, midi: 60, x: 20, y: 30, sp: 10 }, { at: 0, to: 1, midi: 67, x: 20, y: 10, sp: 10 }],
  };
  ok(M.whereAt(map, 1).x === 70 && M.whereAt(map, 1).sys === 0 && M.whereAt(map, 4).sys === 1, 'the line glides between notes and drops to the next line of music');
  const near = M.whereAt(map, 3.99);
  ok(near.sys === 0 && near.x > 120, 'at the end of a line it runs to the edge, not back to the start');
  ok(M.momentAt(map, 118, 20) === 2 && M.momentAt(map, 25, 130) === 4, 'a tap finds the nearest note of the line tapped');
  const w = M.wouldBeAt(map, 0, 64);
  ok(w && w.y < 30 && w.y > 10, 'a wrong note is drawn between the notes around it, where it would have been');
  const on = M.soundingAt(map, 0.5);
  const after = M.soundingAt(map, 1);
  ok(on.spots.length === 2 && on.until === 1 && after.spots.map((s) => s.midi).join() === '60' && after.until === 2 && M.soundingAt(map, 2).spots.length === 0, 'each note is lit from its start to its end, and no longer');
}

// ---------------------------------------------------------------------------
// 5. THE GAMES
// ---------------------------------------------------------------------------
{
  let seed = 7;
  const dice = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  let fair = true;
  for (const level of M.NOTE_LEVELS) {
    let before = null;
    const seen = new Set();
    for (let i = 0; i < 400; i++) {
      const n = M.nextNote(level, before, dice);
      if (n === before || n < level.low || n > level.high || M.isBlack(n)) fair = false;
      seen.add(n);
      before = n;
    }
    for (const n of seen) if (scoreOf(M.noteTune(level, n)).lines[0].notes[0].midi !== n) fair = false;
    for (let m = level.low; m <= level.high; m++) if (!M.isBlack(m) && !seen.has(m)) fair = false;
  }
  ok(fair && M.nextNote(M.NOTE_LEVELS[0], null, () => 1) === 67, 'Read the note asks every white key of its level, never the same twice running, and draws the one it asks');
  let steady = true;
  for (let i = 0; i < 200; i++) {
    let t = M.newTune(dice);
    if (t.length !== M.ECHO_START) steady = false;
    while (t.length < M.ECHO_MAX) { const n = M.longerTune(t, dice); if (n.slice(0, -1).join() !== t.join() || n.at(-1) === t.at(-1) || !n.every((x) => [60, 62, 64, 65, 67].includes(x))) steady = false; t = n; }
  }
  ok(steady, 'Echo grows by one note, inside five fingers, and keeps the tune so far');
  ok(M.echoed([60, 62], [60]) === 'so far' && M.echoed([60, 62], [60, 62]) === 'right' && M.echoed([60, 62], [62]) === 'wrong', 'and knows a right echo from a wrong one');
}

// ---------------------------------------------------------------------------
// THE CANDLES, AND THE CHOIR
// ---------------------------------------------------------------------------
{
  const lit = (notes) => Array.from({ length: notes + 1 }, (_, right) => M.candlesFor(right, notes));
  ok([10, 35, 200].every((n) => { const l = lit(n); return l[0] === 0 && l[1] === 0 && l.at(-1) === 4 && l.every((x, i) => !i || x === l[i - 1] || x === l[i - 1] + 1); }),
     'right notes light the candles one at a time, all four in a short lesson and a long hymn, none for one lucky note');
  ok([1, 2, 3, 7].every((n) => M.voicesFor(0, n) === 0 && M.voicesFor(1, n) >= 1 && M.voicesFor(3, n) === n && M.voicesFor(4, n) === n) && M.voicesFor(1, 3) === 1 && M.voicesFor(4, 0) === 0,
     'the first flame brings a voice in, and by the third the whole choir is singing');
  const player = code('lib/music/score-player.ts');
  ok(/const level = practice \? LEVEL\[joined\.current\[line\]/.test(player) && /const join = useCallback\(\(line: string\) => \{ joined\.current\[line\] = 'normal'; \}/.test(player),
     'and a voice joins without a break in the others');
}

// ---------------------------------------------------------------------------
// THE BAND
// ---------------------------------------------------------------------------
{
  const pc = (m) => ((m % 12) + 12) % 12;
  const steps = Array.from({ length: M.BAND_STEPS }, (_, i) => i);
  ok(M.STYLES.every((s) => {
    const root = M.SONG_KEYS.find((k) => k.id === s.key).root;
    const five = new Set([0, 2, 4, 7, 9].map((d) => pc(root + d)));
    const b = M.bellsOf(s);
    return b.length === M.BELLS && b.every((m, i) => five.has(pc(m)) && (!i || m > b[i - 1])) && b[0] >= 65 && b.at(-1) <= 100;
  }), 'every bell is one of the five notes that fit the key, rising from left to right');
  ok(M.STYLES.every((s) => {
    const root = M.SONG_KEYS.find((k) => k.id === s.key).root;
    const scale = new Set([0, 2, 4, 5, 7, 9, 11].map((d) => pc(root + d)));
    const heard = steps.flatMap((i) => M.bandAt(s, i));
    return heard.every((h) => h.kind !== 'notes' || (h.midis.every((m) => scale.has(pc(m))) && h.steps >= 1)) && M.PLAYERS.every((p) => heard.some((h) => h.player === p));
  }), 'the band never leaves the key, and every player has something to play in every style');
  const kept = M.cleanBand({ style: 'nope', tune: [{ step: 3, bell: 2 }, { step: 3, bell: 2 }, { step: 64, bell: 1 }, { step: 1, bell: 10 }, { step: 1.5, bell: 1 }, null, 'x'] });
  ok(kept.style === M.STYLES[0].id && kept.tune.length === 1 && M.cleanBand(null).tune.length === 0 && M.cleanBand({ tune: steps.flatMap((step) => [0, 1, 2].map((bell) => ({ step, bell }))) }).tune.length <= 128,
     'a tune read back from the device is checked, each bell once to a step');
  ok(/const el = good \? box/.test(code('components/music/PracticeKeyboard.tsx')) && /stars < 1\) return/.test(code('lib/music/sparks.ts')), 'only what goes right throws a note: never a wrong key, never no stars');
  ok((code('lib/music/sparks.ts').match(/if \(!canFly\(home\)/g) ?? []).length === 3 && /canFly = [^;]*!prefersLessMotion\(\)/.test(code('lib/music/sparks.ts')) && /\.music-spark \{[^}]*pointer-events: none/.test(read('app/globals.css')), 'flying notes keep still for those who ask, and can never be in the way of a finger');
  ok(!/getUserMedia|MediaRecorder/.test(code('components/music/Band.tsx') + code('lib/music/band.ts')), 'and it is where bells were rung, never a recording');
}

// ---------------------------------------------------------------------------
// 5b. TODAY'S MIX: a game, the weakest thing known, and something new
// ---------------------------------------------------------------------------
{
  const p = (id, stars, times) => ({ id, stars, times });
  const some = [p('a', 3, 4), p('b', 1, 2), p('c', 1, 1), p('d', 0, 0), p('e', 0, 0)];
  const says = (mix) => mix.map((m) => `${m.kind}:${m.id}`).join(' ');
  ok(M.todaysMix(10, [p('a', 0, 0), p('b', 0, 0)]).length === 0, 'before anything is played there is no mix, only the first lesson');
  ok(says(M.todaysMix(10, some)) === 'game:read again:b new:d', `a game, one of the weakest known, and the next new one (${says(M.todaysMix(10, some))})`);
  ok(says(M.todaysMix(11, some)) === 'game:echo again:c new:d', 'and tomorrow the other game and the other weak one');
  ok(says(M.todaysMix(10, some.slice(0, 1))) === 'game:read again:a', 'when all of it is known there is nothing new to add');
  ok(M.dayNumber(new Date(2026, 11, 23, 0, 5)) - M.dayNumber(new Date(2026, 11, 22, 23, 55)) === 1, 'the day turns at midnight where the person is');
  ok(!/localStorage|streak/i.test(code('lib/music/today.ts')), 'it keeps nothing, and counts no days in a row');
}

// ---------------------------------------------------------------------------
// 6. THE PROMISES
// ---------------------------------------------------------------------------
{
  const files = ['components/music/Practice.tsx', 'components/music/PracticeKeyboard.tsx', 'components/music/Candles.tsx', 'components/music/MusicStage.tsx', 'components/music/Band.tsx', 'lib/music/band.ts', 'components/music/SheetMusic.tsx', 'components/music/LearnPanel.tsx', 'components/music/Games.tsx',
    'lib/music/engrave.ts', 'lib/music/key-sound.ts', 'lib/music/practice-store.ts', 'lib/music/tunes.ts', 'lib/music/lessons.ts', 'lib/music/hymns.ts', 'lib/music/games.ts'];
  const text = files.map(code).join('\n');
  ok(!/\bfetch\(|supabase|lib\/live|XMLHttpRequest|sendBeacon|WebSocket|dangerouslySetInnerHTML|innerHTML|new Function\(|\beval\(/.test(text), 'practice sends nothing anywhere, and writes no markup from a file');
  const engrave = code('lib/music/engrave.ts');
  ok(/refuseHostileText\(xml\);/.test(engrave) && /osmd\.load\(doc\)/.test(engrave), 'the notation library is given a parsed document, never text it could take for an address');
  const everywhere = ['app', 'components', 'lib'].flatMap((d) => fs.readdirSync(path.join(root, d), { recursive: true }).filter((f) => /\.tsx?$/.test(f)).map((f) => path.join(d, f)));
  const early = everywhere.filter((f) => /^import (?!type )[^;]*['"](opensheetmusicdisplay|@\/lib\/music\/engrave)['"]/m.test(code(f)));
  ok(early.length === 0, `and loads only when a sheet is drawn${early.length ? ` (up front in ${early.join(', ')})` : ''}`);
  ok(/"opensheetmusicdisplay": "\d+\.\d+\.\d+"/.test(read('package.json')), 'it is pinned to one exact version');
  ok(/closeAudio\(/.test(code('lib/music/key-sound.ts')) && /prefers-reduced-motion: reduce\) \{ \.gold-star/.test(read('app/globals.css')), 'the keys let their sound go when the screen is left, and the stars keep still for those who ask');
}

fs.rmSync(out, { recursive: true, force: true });
console.log(bad ? `\nRESULT: ${bad} FAILURE(S)` : '\nRESULT: PASS');
process.exit(bad ? 1 : 0);
