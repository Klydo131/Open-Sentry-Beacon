// Makes public/bible/ from the USFM files eBible.org publishes.
//
//   node scripts/build-bible.mjs bsb=<folder of .usfm> kjv=<folder of .usfm>
//
// Run by hand when a text is updated, never in a build: the files it writes
// are in the repository, so a church's copy needs nobody's server to open one.
//
// THE WORDS ARE NOT TOUCHED. Both texts are in the public domain, and
// Scripture is not ours to edit. So this keeps every word and mark, and
// leaves out only what is not the text: footnotes, cross-references, Strong's
// numbers, printed paragraph signs, and the headings editors add. tests/the-bible-beside-the-notes.mjs
// pins a digest of what it writes.
//
// One file a book: { n: name, c: [chapter, ...] }, a chapter being its verses
// in order, chapter[0] the words above verse 1 (a psalm's title). Inside a
// verse "\n" starts a new paragraph and "\t" a new line of poetry. `h`, where
// there is one, is the words above a later verse: { "119:9": "BETH" }.
import fs from 'node:fs';
import path from 'node:path';

const OUT = path.join(import.meta.dirname, '..', 'public', 'bible');
const SKIP = new Set(['FRT', 'GLO', 'XXA', 'BAK']);

// Verses the Berean Standard Bible leaves out, as most modern translations do:
// the oldest copies do not have them. Any other missing number is a mistake.
const ABSENT = new Set(['MAT 17:21', 'MAT 18:11', 'MAT 23:14', 'MRK 7:16', 'MRK 9:44', 'MRK 9:46', 'MRK 11:26', 'MRK 15:28',
  'LUK 17:36', 'LUK 23:17', 'JHN 5:4', 'ACT 8:37', 'ACT 15:34', 'ACT 24:7', 'ACT 28:29', 'ROM 16:24']);

export function readBook(usfm) {
  const code = usfm.match(/\\id (\w{3})/)[1];
  // A psalm's title stands above verse 1; elsewhere such a line is the verse's own words.
  const text = usfm.replace(/^\uFEFF/, '').replace(/^\\d (\\v 1 )?(.*)$/gm, code === 'PSA' ? (_, v, words) => `\\d ${words}${v ? `\n${v}` : ''}` : (_, v, words) => `\\p ${v ?? ''}${words}`)
    .replace(/\\(f|x|fe)\s.*?\\\1\*/gs, '')
    .replace(/\\(\+?w)\s([^|\\]*)(\|[^\\]*)?\\\1\*/g, '$2')
    .replace(/\\\+?(add|nd|wj|qs|tl|bk|k|it|sc)\*/g, '')
    .replace(/\\\+?(add|nd|wj|qs|tl|bk|k|it|sc)\s/g, '')
    // The King James files print a paragraph sign as well as marking one.
    .replace(/¶\s*/g, '')
    // The Berean's files run verses on in one line.
    .replace(/[ \t]*\\v (?=\d)/g, '\n\\v ')
    // Its dots stand for a word left out, and a note taken away can leave a space before a comma.
    .replace(/ \. \. \. /g, ' ').replace(/ +([,;?!]|\.(?!\.))/g, '$1');
  const book = { n: '', c: [] };
  let chapter = null;
  let verse = 0;
  let gap = '';
  const add = (words) => {
    const w = words.replace(/\s+/g, ' ').trim();
    if (!w || !chapter) return;
    const had = chapter[verse] ?? '';
    chapter[verse] = had ? had + (gap || ' ') + w : (gap === '\n' && verse ? '\n' : gap === '\t' ? '\t' : '') + w;
    gap = '';
  };
  for (const line of text.split(/\r?\n/)) {
    const m = line.match(/^\\([a-z]+\d?)\s?(.*)$/s);
    if (!m) { add(line); continue; }
    const [, mark, rest] = m;
    if (mark === 'h') book.n = rest.trim();
    else if (mark === 'c') { chapter = ['']; book.c.push(chapter); verse = 0; gap = '\n'; }
    else if (mark === 'v') {
      const v = rest.match(/^(\d+)\s*(.*)$/s);
      if (!v) throw new Error(`${book.n}: a verse with no number: ${line.slice(0, 60)}`);
      verse = Number(v[1]);
      while (verse > chapter.length && ABSENT.has(`${code} ${book.c.length}:${chapter.length}`)) chapter.push('');
      if (verse !== chapter.length) throw new Error(`${book.n} ${book.c.length}:${verse} is out of order`);
      chapter.push('');
      add(v[2]);
    } else if (['p', 'm', 'b', 'pi1', 'mi', 'nb', 'lf', 'pc'].includes(mark)) { if (mark !== 'nb') gap = '\n'; add(rest); }
    else if (['q1', 'q2', 'qr', 'li1', 'li2'].includes(mark)) { if (gap !== '\n') gap = '\t'; add(rest); }
    // A psalm's title. Further down, the letter over each part of Psalm 119:
    // it belongs above the verse that follows, not in the one before it.
    else if (mark === 'd' && !verse) add(rest);
    // The Berean gives that letter in Hebrew first, then by name.
    else if (mark === 'qa' && !/^[A-Z]/.test(rest)) continue;
    else if (mark === 'd' || mark === 'qa') (book.h ??= {})[`${book.c.length}:${verse + 1}`] = rest.replace(/\s+/g, ' ').trim();
    else if (!['id', 'ide', 'toc1', 'toc2', 'toc3', 'mt1', 'mt2', 'mt3', 's1', 's2', 'r', 'ms', 'ms1', 'sp', 'cl', 'ip', 'is1', 'ili'].includes(mark)) {
      throw new Error(`${book.n}: \\${mark} is not known`);
    }
  }
  return book;
}

if (process.argv[1] === import.meta.filename) {
  const books = [];
  for (const arg of process.argv.slice(2)) {
    const [id, dir] = arg.split('=');
    fs.rmSync(path.join(OUT, id), { recursive: true, force: true });
    fs.mkdirSync(path.join(OUT, id), { recursive: true });
    for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.usfm')).sort()) {
      const usfm = fs.readFileSync(path.join(dir, f), 'utf8');
      const code = usfm.match(/\\id (\w{3})/)[1];
      if (SKIP.has(code)) continue;
      const book = readBook(usfm);
      const left = JSON.stringify(book).match(/\\\\\S*/);
      if (left) throw new Error(`${code}: ${left[0]} was left in`);
      fs.writeFileSync(path.join(OUT, id, `${code}.json`), JSON.stringify(book));
      if (id === 'bsb') books.push([code, book.n, book.c.length]);
    }
  }
  if (books.length) console.log(books.map((b) => `  ${JSON.stringify(b)},`).join('\n'));
}
