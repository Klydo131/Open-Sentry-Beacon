// Makes public/bible/related/ from OpenBible.info's cross references.
//
//   node scripts/build-related.mjs <cross_references.txt>
//
// The file is a line for each pair: from verse, to verse (or verses), votes.
// Kept for a verse: the eight with the most votes, and none with fewer than
// two. A pair whose second half runs into another chapter is left out, because
// the app shows a place inside one chapter. docs/BIBLE-TEXTS.md says where the
// file comes from and what its licence asks; that a change was made is part of it.

import fs from 'node:fs';
import path from 'node:path';

const MOST = 8;
const FEWEST_VOTES = 2;
const OUT = path.join(import.meta.dirname, '..', 'public', 'bible', 'related');

const THEIRS = 'Gen Exod Lev Num Deut Josh Judg Ruth 1Sam 2Sam 1Kgs 2Kgs 1Chr 2Chr Ezra Neh Esth Job Ps Prov Eccl Song Isa Jer Lam Ezek Dan Hos Joel Amos Obad Jonah Mic Nah Hab Zeph Hag Zech Mal Matt Mark Luke John Acts Rom 1Cor 2Cor Gal Eph Phil Col 1Thess 2Thess 1Tim 2Tim Titus Phlm Heb Jas 1Pet 2Pet 1John 2John 3John Jude Rev'.split(' ');
const OURS = 'GEN EXO LEV NUM DEU JOS JDG RUT 1SA 2SA 1KI 2KI 1CH 2CH EZR NEH EST JOB PSA PRO ECC SNG ISA JER LAM EZK DAN HOS JOL AMO OBA JON MIC NAM HAB ZEP HAG ZEC MAL MAT MRK LUK JHN ACT ROM 1CO 2CO GAL EPH PHP COL 1TH 2TH 1TI 2TI TIT PHM HEB JAS 1PE 2PE 1JN 2JN 3JN JUD REV'.split(' ');

const one = (s) => {
  const [book, chapter, verse] = s.split('.');
  const at = THEIRS.indexOf(book);
  if (at < 0 || !/^\d+$/.test(chapter) || !/^\d+$/.test(verse)) throw new Error(`Not a verse I know: ${s}`);
  return { at, code: OURS[at], chapter: Number(chapter), verse: Number(verse) };
};

const [head, ...lines] = fs.readFileSync(process.argv[2], 'utf8').split(/\r?\n/).filter(Boolean);
if (!/^From Verse\tTo Verse\tVotes/.test(head)) throw new Error('This is not the file it should be: its first line is different.');

const books = new Map(OURS.map((code) => [code, new Map()]));
let across = 0;
let nowhere = 0;
// A few places carry another edition's number (3 John 15 is the end of verse 14 here).
const text = Object.fromEntries(OURS.map((code) => [code, JSON.parse(fs.readFileSync(path.join(OUT, '..', 'kjv', `${code}.json`), 'utf8')).c]));
const there = (p) => Boolean(text[p.code][p.chapter - 1]?.[p.verse]);
for (const line of lines) {
  const [from, to, votes] = line.split('\t');
  if (Number(votes) < FEWEST_VOTES) continue;
  const a = one(from);
  const [first, last] = to.split('-').map(one);
  if (last && (last.at !== first.at || last.chapter !== first.chapter)) { across += 1; continue; }
  if (!there(a) || !there(first) || (last && !there(last))) { nowhere += 1; continue; }
  const key = `${a.chapter}:${a.verse}`;
  const list = books.get(a.code).get(key) ?? [];
  list.push([Number(votes), `${first.code}${first.chapter}:${first.verse}${last && last.verse > first.verse ? `-${last.verse}` : ''}`]);
  books.get(a.code).set(key, list);
}

fs.mkdirSync(OUT, { recursive: true });
let kept = 0;
for (const [code, verses] of books) {
  const sorted = [...verses].sort(([a], [b]) => { const [c, v] = a.split(':').map(Number); const [d, w] = b.split(':').map(Number); return c - d || v - w; });
  const book = {};
  for (const [key, list] of sorted) {
    book[key] = list.sort((a, b) => b[0] - a[0]).slice(0, MOST).map(([, place]) => place).join(' ');
    kept += Math.min(MOST, list.length);
  }
  fs.writeFileSync(path.join(OUT, `${code}.json`), JSON.stringify(book));
}
console.log(`${kept} related places in ${books.size} books; ${across} that run into another chapter left out, and ${nowhere} at a number no verse here has. ${head.split('#')[1] ?? ''}`);
