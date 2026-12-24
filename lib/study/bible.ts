// The Bible, beside the notes in the Study Room.
//
// THE WORDS ARE IN THE APP. public/bible holds two whole translations as plain
// files, one a book, so reading asks no other company for anything and nobody
// outside learns what somebody reads. Both are in the public domain
// (docs/BIBLE-TEXTS.md says where they come from and what their owners ask).
// Nothing about what is read leaves the device, or is kept anywhere but on it.
//
// A chapter is its verses in order: chapter[0] the words above verse 1 (a
// psalm's title), chapter[16] verse 16. In a verse "\n" starts a paragraph and
// "\t" a line of poetry. A verse this translation does not have is ''.

export type Version = 'kjv' | 'bsb';
export const VERSIONS: Record<Version, { name: string; short: string; about: string }> = {
  kjv: { name: 'King James Version', short: 'KJV', about: 'The English of 1769' },
  bsb: { name: 'Berean Standard Bible', short: 'BSB', about: 'Today’s English' },
};

export interface Book { code: string; name: string; chapters: number; also: string[] }
export interface Place { book: string; chapter: number; from?: number; to?: number }
/** `h` is the words above a verse further down: { '119:9': 'BETH' }. */
type BookText = { n: string; c: string[][]; h?: Record<string, string> };

/** Code, name, chapters, and other names people type: short forms, and Tagalog. */
const TABLE: [string, string, number, string][] = [
  ['GEN', 'Genesis', 50, 'genesis|gn'],
  ['EXO', 'Exodus', 40, 'exodo|ex'],
  ['LEV', 'Leviticus', 27, 'levitico|lv'],
  ['NUM', 'Numbers', 36, 'mga bilang|bilang|nm'],
  ['DEU', 'Deuteronomy', 34, 'deuteronomio|dt'],
  ['JOS', 'Joshua', 24, 'josue'],
  ['JDG', 'Judges', 21, 'mga hukom|hukom'],
  ['RUT', 'Ruth', 4, 'rt'],
  ['1SA', '1 Samuel', 31, '1 sm'],
  ['2SA', '2 Samuel', 24, '2 sm'],
  ['1KI', '1 Kings', 22, '1 mga hari|1 hari|1 kgs'],
  ['2KI', '2 Kings', 25, '2 mga hari|2 hari|2 kgs'],
  ['1CH', '1 Chronicles', 29, '1 mga cronica|1 cronica'],
  ['2CH', '2 Chronicles', 36, '2 mga cronica|2 cronica'],
  ['EZR', 'Ezra', 10, 'esdras'],
  ['NEH', 'Nehemiah', 13, 'nehemias'],
  ['EST', 'Esther', 10, 'ester'],
  ['JOB', 'Job', 42, ''],
  ['PSA', 'Psalms', 150, 'psalm|mga awit|awit|ps|pss'],
  ['PRO', 'Proverbs', 31, 'mga kawikaan|kawikaan|prv'],
  ['ECC', 'Ecclesiastes', 12, 'eclesiastes|mangangaral'],
  ['SNG', 'Song of Solomon', 8, 'song of songs|awit ng mga awit|sos'],
  ['ISA', 'Isaiah', 66, 'isaias'],
  ['JER', 'Jeremiah', 52, 'jeremias'],
  ['LAM', 'Lamentations', 5, 'mga panaghoy|panaghoy'],
  ['EZK', 'Ezekiel', 48, 'ezequiel|ezk'],
  ['DAN', 'Daniel', 12, 'dn'],
  ['HOS', 'Hosea', 14, 'oseas'],
  ['JOL', 'Joel', 3, 'jl'],
  ['AMO', 'Amos', 9, ''],
  ['OBA', 'Obadiah', 1, 'obadias'],
  ['JON', 'Jonah', 4, 'jonas'],
  ['MIC', 'Micah', 7, 'mikas'],
  ['NAM', 'Nahum', 3, 'nahum'],
  ['HAB', 'Habakkuk', 3, 'habacuc'],
  ['ZEP', 'Zephaniah', 3, 'zefanias'],
  ['HAG', 'Haggai', 2, 'hagai'],
  ['ZEC', 'Zechariah', 14, 'zacarias'],
  ['MAL', 'Malachi', 4, 'malakias'],
  ['MAT', 'Matthew', 28, 'mateo|mt'],
  ['MRK', 'Mark', 16, 'marcos|mk'],
  ['LUK', 'Luke', 24, 'lucas|lk'],
  ['JHN', 'John', 21, 'juan|jn'],
  ['ACT', 'Acts', 28, 'mga gawa|gawa'],
  ['ROM', 'Romans', 16, 'mga taga roma|roma|rm'],
  ['1CO', '1 Corinthians', 16, '1 mga taga corinto|1 corinto'],
  ['2CO', '2 Corinthians', 13, '2 mga taga corinto|2 corinto'],
  ['GAL', 'Galatians', 6, 'mga taga galacia|galacia'],
  ['EPH', 'Ephesians', 6, 'mga taga efeso|efeso'],
  ['PHP', 'Philippians', 4, 'mga taga filipos|filipos|php|phil'],
  ['COL', 'Colossians', 4, 'mga taga colosas|colosas'],
  ['1TH', '1 Thessalonians', 5, '1 mga taga tesalonica|1 tesalonica'],
  ['2TH', '2 Thessalonians', 3, '2 mga taga tesalonica|2 tesalonica'],
  ['1TI', '1 Timothy', 6, '1 kay timoteo|1 timoteo|1 tm'],
  ['2TI', '2 Timothy', 4, '2 kay timoteo|2 timoteo|2 tm'],
  ['TIT', 'Titus', 3, 'kay tito|tito'],
  ['PHM', 'Philemon', 1, 'kay filemon|filemon|phm|phlm'],
  ['HEB', 'Hebrews', 13, 'mga hebreo|hebreo'],
  ['JAS', 'James', 5, 'santiago|jas'],
  ['1PE', '1 Peter', 5, '1 pedro|1 pt'],
  ['2PE', '2 Peter', 3, '2 pedro|2 pt'],
  ['1JN', '1 John', 5, '1 juan|1 jn'],
  ['2JN', '2 John', 1, '2 juan|2 jn'],
  ['3JN', '3 John', 1, '3 juan|3 jn'],
  ['JUD', 'Jude', 1, 'judas'],
  ['REV', 'Revelation', 22, 'pahayag|apocalipsis|rv|revelations'],
];
export const BOOKS: Book[] = TABLE.map(([code, name, chapters, also]) => ({ code, name, chapters, also: also ? also.split('|') : [] }));
export const bookOf = (code: string): Book => BOOKS.find((b) => b.code === code) ?? BOOKS[0];

const plain = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f.]/g, '').replace(/\s+/g, ' ').trim();
const tight = (s: string) => plain(s).replace(/ /g, '');

/** The book somebody means: its name, a short form, or how its name begins. */
export function findBook(typed: string): Book | null {
  const t = tight(typed).replace(/^iii(?=[a-z])/, '3').replace(/^ii(?=[a-z])/, '2').replace(/^i(?=(sam|kin|chr|cor|the|tim|pet|joh))/, '1');
  if (!t) return null;
  const names = (b: Book) => [b.name, b.code, ...b.also].map(tight);
  return BOOKS.find((b) => names(b).includes(t))
    ?? (t.length >= 2 ? BOOKS.find((b) => tight(b.name).startsWith(t)) ?? BOOKS.find((b) => names(b).some((n) => n.startsWith(t))) : undefined)
    ?? null;
}

/** "John 3:16-18", "1 cor 13", "ps 23 4", "Juan 3.16": a place, or null. */
export function parsePlace(typed: string): Place | null {
  const m = plain(typed.replace(/[\u2013\u2014]/g, '-').replace(/(\d)\s*\.\s*(\d)/g, '$1:$2'))
    .match(/^((?:[1-3]|i{1,3})?\s*[a-z][a-z ]*?)\s*(?:(\d{1,3})(?:\s*[: ]\s*(\d{1,3})(?:\s*-\s*(\d{1,3}))?)?)?$/);
  if (!m) return null;
  const book = findBook(m[1]);
  if (!book) return null;
  // Jude 5 is a verse: a book of one chapter has no chapter to name.
  const one = book.chapters === 1 && m[2] && !m[3] && Number(m[2]) > 1;
  const chapter = one ? 1 : Number(m[2] ?? 1);
  const from = one ? Number(m[2]) : m[3] ? Number(m[3]) : undefined;
  if (chapter < 1 || chapter > book.chapters || from === 0) return null;
  const to = m[4] ? Number(m[4]) : from;
  return { book: book.code, chapter, ...(from ? { from, to: Math.max(from, to ?? from) } : {}) };
}

/** "John 3:16-18" and "Psalm 23:1, 4". */
export function nameOf(code: string, chapter: number, verses: number[] = []): string {
  const name = code === 'PSA' ? 'Psalm' : bookOf(code).name;
  const runs: string[] = [];
  const v = [...new Set(verses)].sort((a, b) => a - b);
  for (let i = 0; i < v.length; i += 1) {
    let j = i;
    while (v[j + 1] === v[j] + 1) j += 1;
    runs.push(i === j ? `${v[i]}` : `${v[i]}-${v[j]}`);
    i = j;
  }
  return `${name} ${chapter}${runs.length ? `:${runs.join(', ')}` : ''}`;
}

/** One line of plain words. */
export const flat = (verse: string) => verse.replace(/\s+/g, ' ').trim();

/** What goes on the page: the words, then where they are from. Skipped verses are marked. */
export function quoteOf(chapterText: string[], code: string, chapter: number, verses: number[], version: Version): string {
  const v = [...new Set(verses)].sort((a, b) => a - b).filter((n) => chapterText[n]);
  const words = v.map((n, i) => `${i && n !== v[i - 1] + 1 ? '… ' : ''}${flat(chapterText[n])}`).join(' ');
  return `${words}\n${nameOf(code, chapter, v)} (${VERSIONS[version].short})`;
}

// ---- Getting the words -------------------------------------------------------

/** Kept apart from the app's own files, so an update never throws the Bible away.
 *  Raise the number when the texts change, or a device goes on reading the old ones. */
const KEPT = 'bible-1';
const held = new Map<string, Promise<BookText>>();
const address = (version: Version, code: string) => `/bible/${version}/${code}.json`;
const hasCache = () => typeof caches !== 'undefined';

async function fetchBook(version: Version, code: string): Promise<BookText> {
  const url = address(version, code);
  const shelf = hasCache() ? await caches.open(KEPT).catch(() => null) : null;
  const kept = await shelf?.match(url).catch(() => undefined);
  if (kept) {
    try { return whole(await kept.json()); } catch { await shelf?.delete(url).catch(() => false); }
  }
  const res = await fetch(url);
  if (!res.ok) throw new Error('This book is not on this device yet.');
  // Kept only once it has been read as a book: a wifi sign-in page also says 200.
  const copy = res.clone();
  const book = whole(await res.json());
  await shelf?.put(url, copy).catch(() => { /* no room: it is still read */ });
  return book;
}

function whole(book: BookText): BookText {
  if (typeof book?.n !== 'string' || !Array.isArray(book.c) || !book.c.every(Array.isArray)) throw new Error('This book did not arrive whole.');
  return book;
}

export function readBook(version: Version, code: string): Promise<BookText> {
  const key = `${version}/${code}`;
  let book = held.get(key);
  if (!book) {
    book = fetchBook(version, code);
    held.set(key, book);
    book.catch(() => held.delete(key));
  }
  return book;
}

/** How many of the 66 books this device already keeps. */
export async function booksKept(version: Version): Promise<number> {
  if (!hasCache()) return 0;
  const shelf = await caches.open(KEPT);
  const keys = await shelf.keys();
  // A translation the app had until 24 December 2026: its room is given back.
  await Promise.all(keys.filter((r) => new URL(r.url).pathname.startsWith('/bible/web/')).map((r) => shelf.delete(r)));
  return keys.filter((r) => new URL(r.url).pathname.startsWith(`/bible/${version}/`)).length;
}

/** Every book, a few at a time. `step` hears how many are in. */
export async function readAll(version: Version, step: (done: number) => void, stop: () => boolean = () => false): Promise<void> {
  let next = 0;
  let done = 0;
  await Promise.all(Array.from({ length: 4 }, async () => {
    while (next < BOOKS.length && !stop()) {
      const b = BOOKS[next];
      next += 1;
      await readBook(version, b.code);
      // Its related places go with it, so they are there with no signal too.
      await relatedTo(b.code, 1, []).catch(() => { /* the book itself is what was asked for */ });
      done += 1;
      step(done);
    }
  }));
}

// ---- Verses that speak of the same thing ---------------------------------------

/** The places related to each verse of a book, best first: { '3:16': 'ROM5:8 1JN4:9-10' }. */
const heldRelated = new Map<string, Promise<Record<string, string>>>();
const isPlaces = (o: unknown): o is Record<string, string> => Boolean(o) && typeof o === 'object' && !Array.isArray(o) && Object.values(o as object).every((v) => typeof v === 'string');

async function fetchRelated(code: string): Promise<Record<string, string>> {
  const url = `/bible/related/${code}.json`;
  const shelf = hasCache() ? await caches.open(KEPT).catch(() => null) : null;
  const kept = await shelf?.match(url).catch(() => undefined);
  const old: unknown = await kept?.json().catch(() => null);
  if (isPlaces(old)) return old;
  const res = await fetch(url);
  if (!res.ok) throw new Error('These are not on this device yet.');
  const copy = res.clone();
  const places: unknown = await res.json();
  if (!isPlaces(places)) throw new Error('These did not arrive whole.');
  await shelf?.put(url, copy).catch(() => { /* no room: they are still read */ });
  return places;
}

export const RELATED_MAX = 12;

/** Places related to the chosen verses: the best of each verse first, none twice, none of the chosen. */
export async function relatedTo(code: string, chapter: number, verses: number[]): Promise<Required<Place>[]> {
  let book = heldRelated.get(code);
  if (!book) {
    book = fetchRelated(code);
    heldRelated.set(code, book);
    book.catch(() => heldRelated.delete(code));
  }
  const all = await book;
  const lists = verses.map((v) => (all[`${chapter}:${v}`] ?? '').split(' ').filter(Boolean));
  const out: Required<Place>[] = [];
  const seen = new Set<string>();
  for (let i = 0; i < Math.max(0, ...lists.map((l) => l.length)); i += 1) {
    for (const list of lists) {
      const m = list[i]?.match(/^([0-9A-Z]{3})(\d+):(\d+)(?:-(\d+))?$/);
      if (!m || seen.has(m[0]) || out.length >= RELATED_MAX) continue;
      seen.add(m[0]);
      const place = { book: m[1], chapter: Number(m[2]), from: Number(m[3]), to: Number(m[4] ?? m[3]) };
      const chosen = place.book === code && place.chapter === chapter && verses.some((v) => v >= place.from && v <= place.to);
      if (!chosen) out.push(place);
    }
  }
  return out;
}

export interface Found { book: string; chapter: number; verse: number; words: string }
export const FOUND_MAX = 100;

/** Words only, a space before each, so " lov" finds love and loved but not beloved. */
const wordsOf = (s: string) => ` ${plain(s.replace(/[‘’]/g, "'").replace(/[^\p{L}\p{N}']/gu, ' ').replace(/(^|\s)'+/g, '$1'))}`;

/** Verses with a word that starts like each word typed, in the Bible's order. Fetches what is not in yet. */
export async function search(version: Version, typed: string): Promise<{ found: Found[]; total: number }> {
  const want = wordsOf(typed).split(' ').filter(Boolean).map((w) => ` ${w}`);
  const found: Found[] = [];
  let total = 0;
  if (!want.length) return { found, total };
  for (const b of BOOKS) {
    const { c } = await readBook(version, b.code);
    c.forEach((chapter, ci) => chapter.forEach((verse, vi) => {
      if (!vi || !verse) return;
      const low = wordsOf(verse);
      if (!want.every((w) => low.includes(w))) return;
      total += 1;
      if (found.length < FOUND_MAX) found.push({ book: b.code, chapter: ci + 1, verse: vi, words: flat(verse) });
    }));
  }
  return { found, total };
}
