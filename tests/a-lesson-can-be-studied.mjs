// "Study this" and "Make it a lesson" (lib/lesson-to-study.ts,
// lib/study/page-to-lesson.ts).
//
//   node tests/a-lesson-can-be-studied.mjs

import { build } from 'esbuild';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

let bad = 0;
const ok = (c, m) => { if (!c) bad += 1; console.log(`${c ? 'OK   ' : 'FAIL '} ${m}`); };
const read = (f) => readFileSync(f, 'utf8');
const dir = mkdtempSync(join(tmpdir(), 'lesson-'));
const load = async (entry) => {
  const out = join(dir, `${entry.replace(/\W/g, '_')}.mjs`);
  await build({ entryPoints: [entry], bundle: true, platform: 'node', format: 'esm', outfile: out, logLevel: 'error', alias: { '@': resolve('.') } });
  return import(pathToFileURL(out).href);
};
const c = await load('lib/lesson-to-study.ts');
const { pageAsLesson } = await load('lib/study/page-to-lesson.ts');

const lesson = { id: 'l1', title: 'Rest', series: 'Peace', body: '**Come** to me\r\n\r\n- a *quiet* place\n![x](https://example.org/x.png)\n<img src=x>' };

// --- carried once, by the one who packed it
c.carryLesson('me', lesson);
ok(c.takeLesson('me')?.id === 'l1' && c.takeLesson('me') === null, 'a lesson is carried once, then it is gone');
c.carryLesson('me', lesson);
ok(c.takeLesson('someone-else') === null && c.takeLesson('me') === null, "and somebody else's is thrown away, not left for later");
c.carryPage('me', { title: 't', body: 'b', leftBehind: 0 });
ok(c.takePage('someone-else') === null && c.takePage('me') === null, 'the same for a page on its way to being a lesson');
const src = read('lib/lesson-to-study.ts').replace(/\/\/.*$/gm, '');
ok(!/Storage|location|fetch|cookie/.test(src), 'it is never written to the device, the address or the network');

// --- the page it becomes
const mine = c.lessonPage(lesson, 'ds');
const say = mine.map((l) => l.words);
ok(say[0] === 'From the lessons: Peace' && say[1] === 'The lesson' && say[2] === 'Come to me', 'the page opens on the lesson, without its asterisks');
ok(mine[3].kind === 'bullet' && mine[3].words === 'a quiet place', 'a dash becomes a point');
ok(mine.every((l) => ['h2', 'text', 'quote', 'todo', 'bullet'].includes(l.kind)) && say.some((w) => w.includes('<img src=x>')),
  'a picture or a tag typed in a lesson stays words, never something to fetch');
ok(say.includes('In my own words') && say.includes('What I want to ask my Guide') && mine.some((l) => l.kind === 'todo'), 'an Explorer is asked open questions, and one thing to do');
const guide = c.lessonPage(lesson, 'dm').map((l) => l.words);
ok(guide.includes('Questions to ask') && !guide.includes('What I want to ask my Guide'), 'a Guide gets a page for preparing instead');
ok(!c.lessonPage({ ...lesson, series: '' }, 'ds')[0].words.startsWith('From'), 'a lesson in no series does not name one');

// --- a page becoming a lesson
const text = (...runs) => ({ toDelta: () => runs });
const block = (flavour, type, t, children = []) => ({ flavour: `affine:${flavour}`, props: { type }, text: t, children });
const store = { getBlocksByFlavour: () => [{ model: block('note', '', undefined, [
  block('paragraph', 'h2', text({ insert: 'Read', attributes: { bold: true } })),
  block('paragraph', 'text', text({ insert: 'He ' }, { insert: 'gives ', attributes: { bold: true } }, { insert: 'rest', attributes: { link: 'https://example.org/a' } })),
  block('list', 'bulleted', text({ insert: 'one' }), [block('list', 'bulleted', text({ insert: 'under' }))]),
  block('image', ''), block('table', ''),
]) }] };
const made = pageAsLesson(store);
ok(made.body === '**Read**\nHe **gives** rest (https://example.org/a)\n- one\n  - under', `a page's words become a lesson's (${JSON.stringify(made.body)})`);
ok(made.leftBehind === 2, 'pictures and tables stay behind, and are counted so the writer is told');

// --- who is offered it, and where
const studies = read('components/LiveStudies.tsx');
ok(/<StudyThis\s+who=\{profile\.id\}/.test(studies), 'every lesson in the live app can be studied, by whoever may read it');
ok(/!demo && me\.role !== 'ds' \?/.test(read('components/study/StudyRoom.tsx')), 'only somebody who may write lessons is offered Make it a lesson');
ok(/who && canWrite \? takePage\(who\) : null/.test(studies), 'and the lesson form takes a page only where writing is allowed');
ok(/Nobody else sees it until you press Save and share/.test(studies), 'the form says that nothing has been shared yet');
ok(/find\(\(e\) => !e\.trashed && e\.lessonId === lesson\.id\)/.test(read('components/study/StudyRoomEditor.tsx')), 'pressing Study this again opens the same page');

console.log(bad ? `\nRESULT: ${bad} FAILED` : '\nRESULT: ALL OK');
process.exit(bad ? 1 : 0);
