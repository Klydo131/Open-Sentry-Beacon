'use client';

// The Bible beside the notes: read a chapter, tap verses, put them on the page,
// say them from memory.
//
// The words come from lib/study/bible.ts, which reads them from the app's own
// files. This panel is fetched the first time somebody presses Bible
// (StudyRoomEditor), so nobody pays for it before that. What is read stays on
// this device: the place is kept only until the tab is closed, under the
// person's own id, so a shared tablet does not show the next person where the
// last one was reading.

import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { ChevronLeftGlyph, CloseGlyph, SearchGlyph } from '@/components/Glyph';
import { BACK_MAX } from '@/lib/study/review';
import { copyText } from '@/lib/share';
import { StudyMemory } from '@/components/study/StudyMemory';
import {
  BOOKS, FOUND_MAX, VERSIONS,
  bookOf, booksKept, flat, nameOf, parsePlace, quoteOf, readAll, readBook, relatedTo, search,
  type Found, type Place, type Version,
} from '@/lib/study/bible';

type Open = { version: Version; book: string; chapter: number };
type Related = { of: string; back: Open; verses: number[]; places: Required<Place>[] };
type Results = { typed: string; found: Found[]; total: number };

const START: Open = { version: 'web', book: 'JHN', chapter: 1 };
const isVersion = (v: unknown): v is Version => v === 'web' || v === 'kjv';
const NO_SIGNAL = 'This book is not on this device yet. Open it once with a signal and it stays here.';

function whereLeftOff(key: string): Open {
  try {
    const kept = JSON.parse(sessionStorage.getItem(key) ?? 'null') as Partial<Open> | null;
    const book = BOOKS.find((b) => b.code === kept?.book);
    const chapter = Number(kept?.chapter);
    if (kept && book && isVersion(kept.version) && chapter >= 1 && chapter <= book.chapters) {
      return { version: kept.version, book: book.code, chapter };
    }
  } catch { /* storage refused: start at the start */ }
  return START;
}

/** The chapter before or after this one, across books. */
function beside(at: Open, step: 1 | -1): Open | null {
  const chapter = at.chapter + step;
  if (chapter >= 1 && chapter <= bookOf(at.book).chapters) return { ...at, chapter };
  const next = BOOKS[BOOKS.findIndex((b) => b.code === at.book) + step];
  return next ? { ...at, book: next.code, chapter: step > 0 ? 1 : next.chapters } : null;
}

export function StudyBible({ who, onAdd, onLater, onClose }: {
  /** Whose reading this is. */
  who: string;
  /** Puts a quote on the page; gives back the way to take it off, or null. */
  onAdd: (quote: string) => (() => void) | null;
  /** Keeps a verse for Review; gives back what to say, and the way to undo it. */
  onLater: (place: string, words: string) => { words: string; button?: { label: string; press: () => void } };
  onClose: () => void;
}) {
  const key = `beacon.bible.${who}`;
  const [at, setAt] = useState<Open>(() => whereLeftOff(key));
  // The chapter on the screen, with the place it belongs to: until the next
  // one arrives, the last one stays, and nothing can be picked from the wrong one.
  const [text, setText] = useState<{ at: Open; verses: string[]; above: Record<string, string> } | null>(null);
  const [trouble, setTrouble] = useState('');
  const [again, setAgain] = useState(0);
  const [picked, setPicked] = useState<number[]>([]);
  const [cursor, setCursor] = useState(1);
  const [typed, setTyped] = useState('');
  const [results, setResults] = useState<Results | null>(null);
  const [related, setRelated] = useState<Related | null>(null);
  const [busy, setBusy] = useState('');
  const [kept, setKept] = useState<number | null>(null);
  const [memory, setMemory] = useState(false);
  const [said, setSaid] = useState<{ words: string; stays?: boolean; button?: { label: string; press: () => void } } | null>(null);

  // Two sizes, where it is a sheet over the page: big to read, small to write
  // beside. Remembered until the tab is closed.
  const [size, setSize] = useState<'big' | 'small'>(() => {
    try { return sessionStorage.getItem(`${key}:size`) === 'small' ? 'small' : 'big'; } catch { return 'big'; }
  });
  const resize = (to: 'big' | 'small') => {
    setSize(to);
    try { sessionStorage.setItem(`${key}:size`, to); } catch { /* storage refused */ }
  };
  const drag = useRef<{ y: number; tall: number; now: number } | null>(null);
  const letGo = (meant: boolean) => {
    const by = drag.current?.now ?? 0;
    drag.current = null;
    if (panel.current) panel.current.style.height = '';
    if (!meant) return;
    if (Math.abs(by) < 6) resize(size === 'big' ? 'small' : 'big');
    else if (Math.abs(by) > 40) resize(by > 0 ? 'big' : 'small');
  };

  const panel = useRef<HTMLElement | null>(null);
  const page = useRef<HTMLDivElement | null>(null);
  const alive = useRef(true);
  /** The verse a reference asked for, once its chapter is on the screen. */
  const goTo = useRef<{ from: number; to: number } | null>(null);
  const showVerse = useRef(0);

  useEffect(() => {
    alive.current = true;
    panel.current?.focus({ preventScroll: true });
    return () => { alive.current = false; };
  }, []);

  useEffect(() => {
    if (!said || said.stays) return;
    const t = setTimeout(() => setSaid(null), 8000);
    return () => clearTimeout(t);
  }, [said]);

  const { version } = at;
  const countKept = useCallback(() => {
    booksKept(version).then((n) => { if (alive.current) setKept(n); }, () => { if (alive.current) setKept(null); });
  }, [version]);

  useEffect(() => {
    let current = true;
    setTrouble('');
    try { sessionStorage.setItem(key, JSON.stringify(at)); } catch { /* storage refused */ }
    readBook(at.version, at.book).then((book) => {
      if (!current) return;
      const verses = book.c[at.chapter - 1] ?? [];
      const want = goTo.current;
      goTo.current = null;
      setText({ at, verses, above: book.h ?? {} });
      if (want) {
        const asked = verses.map((_, n) => n).filter((n) => n >= want.from && n <= want.to && verses[n]);
        setPicked(asked);
        setCursor(asked[0] ?? 1);
        showVerse.current = want.from;
      } else setPicked((was) => was.filter((n) => verses[n]));
      countKept();
    }, () => { if (current) { setTrouble(NO_SIGNAL); setText(null); setPicked([]); } });
    return () => { current = false; };
  }, [at, key, again, countKept]);

  // Once the chapter is drawn: a long one is not there yet when it is set.
  useEffect(() => {
    const verse = showVerse.current;
    showVerse.current = 0;
    if (verse) page.current?.querySelector(`[data-verse="${verse}"], [data-verse-none="${verse}"]`)?.scrollIntoView({ block: 'center' });
  }, [text]);

  const move = (to: Open, verses?: { from: number; to: number }) => {
    goTo.current = verses ?? null;
    setPicked([]);
    setCursor(1);
    setMemory(false);
    setResults(null);
    setRelated(null);
    setSaid(null);
    page.current?.scrollTo({ top: 0 });
    setAt({ ...to });
  };

  // --- Finding -----------------------------------------------------------------

  const lookFor = async (words: string) => {
    setMemory(false);
    setResults(null);
    setRelated(null);
    setSaid(null);
    setBusy('Looking…');
    try {
      // Every book has to be here to look through it; said only when it is slow.
      let quick = true;
      const t = setTimeout(() => { quick = false; }, 400);
      await readAll(version, (n) => {
        if (!quick && alive.current) setBusy(`Fetching the Bible, once: ${n} of ${BOOKS.length} books`);
      }, () => !alive.current);
      clearTimeout(t);
      const { found, total } = await search(version, words);
      if (!alive.current) return;
      setResults({ typed: words, found, total });
      page.current?.scrollTo({ top: 0 });
    } catch {
      if (alive.current) setSaid({ words: 'Looking for words needs the whole Bible on this device. Try again with a signal.' });
    }
    if (alive.current) { setBusy(''); countKept(); }
  };

  const find = (e: React.FormEvent) => {
    e.preventDefault();
    const words = typed.trim();
    if (!words || busy) return;
    // The keyboard goes away, or it covers what was found.
    (document.activeElement as HTMLElement | null)?.blur();
    const place = parsePlace(words);
    if (!place) { void lookFor(words); return; }
    setTyped('');
    move({ version, book: place.book, chapter: place.chapter }, place.from ? { from: place.from, to: place.to ?? place.from } : undefined);
    // "mark" and "judge" are books and words. The book opens; the word is one tap away.
    if (!/\d/.test(words)) {
      setSaid({ words: `Opened ${bookOf(place.book).name}.`, button: { label: `Find “${words}” instead`, press: () => void lookFor(words) } });
    }
  };

  const keepAll = async () => {
    setBusy('Keeping the Bible on this device…');
    try {
      await readAll(version, (n) => { if (alive.current) setBusy(`Keeping ${n} of ${BOOKS.length} books`); }, () => !alive.current);
    } catch { /* the count below says how far it got */ }
    if (!alive.current) return;
    setBusy('');
    const n = await booksKept(version).catch(() => 0);
    if (!alive.current) return;
    setKept(n);
    if (n < BOOKS.length) setSaid({ words: `${n} of ${BOOKS.length} books are kept. Try again with a better signal, or free some space.` });
  };

  // --- Verses --------------------------------------------------------------------

  const ready = text && text.at.book === at.book && text.at.chapter === at.chapter && text.at.version === version;
  const chosen = useMemo(() => [...picked].sort((a, b) => a - b), [picked]);
  const here = nameOf(at.book, at.chapter);

  const chosenWords = ready ? chosen.map((n) => flat(text.verses[n])).join(' ') : '';

  /** Put away for Review (lib/study/review.ts): the same words, back in a day. */
  const later = () => {
    if (!ready || !chosen.length) return;
    if (chosenWords.length > BACK_MAX) {
      setSaid({ words: 'That is a lot to remember at once. Choose a few verses.' });
      return;
    }
    const told = onLater(`${nameOf(at.book, at.chapter, chosen)} (${VERSIONS[version].short})`, chosenWords);
    setSaid(told.button ? { ...told, button: { ...told.button, press: () => { told.button?.press(); setSaid({ words: 'Taken out of Review.' }); } } } : told);
    if (!memory) setPicked([]);
  };

  const toggle = (n: number) => {
    // Somebody selecting words to copy is not choosing a verse.
    if (window.getSelection()?.toString()) return;
    setCursor(n);
    setSaid(null);
    setPicked((was) => (was.includes(n) ? was.filter((v) => v !== n) : [...was, n]));
  };

  /** One stop for Tab, and the arrows from verse to verse: a psalm of 176 is not 176 stops. */
  const onVerseKey = (e: React.KeyboardEvent, n: number) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(n); return; }
    const all = (text?.verses ?? []).map((_, i) => i).filter((i) => i && text!.verses[i]);
    const i = all.indexOf(n);
    const to = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? all[i + 1]
      : e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? all[i - 1]
        : e.key === 'Home' ? all[0] : e.key === 'End' ? all.at(-1) : undefined;
    if (!to) return;
    e.preventDefault();
    setCursor(to);
    page.current?.querySelector<HTMLElement>(`[data-verse="${to}"]`)?.focus();
  };

  const add = () => {
    if (!ready || !chosen.length) return;
    const undo = onAdd(quoteOf(text.verses, at.book, at.chapter, chosen, version));
    if (!undo) return;
    setSaid({
      words: `${nameOf(at.book, at.chapter, chosen)} is on your page.`,
      button: { label: 'Undo', press: () => { undo(); setSaid({ words: 'Taken off your page.' }); } },
    });
    if (!memory) setPicked([]);
  };

  const copy = async () => {
    if (!ready || !chosen.length) return;
    const done = await copyText(quoteOf(text.verses, at.book, at.chapter, chosen, version));
    setSaid({ words: done ? 'Copied.' : 'This device did not let the app copy. Hold a finger on the words to copy them.' });
  };

  /** Other places that speak of the same thing. */
  const showRelated = async () => {
    if (!ready || !chosen.length) return;
    const of = nameOf(at.book, at.chapter, chosen);
    setSaid(null);
    setBusy('Looking…');
    const places = await relatedTo(at.book, at.chapter, chosen).catch(() => null);
    if (!alive.current) return;
    setBusy('');
    if (!places) { setSaid({ words: 'Related verses are not on this device yet. Try again with a signal.' }); return; }
    if (!places.length) { setSaid({ words: `Nothing is listed for ${of}. Try the verse beside it.` }); return; }
    setMemory(false);
    setRelated({ of, back: at, verses: chosen, places });
    page.current?.scrollTo({ top: 0 });
  };

  /** Opens one, and leaves a way back to the verse it started from. */
  const openRelated = (place: Required<Place>) => {
    if (!related) return;
    const { of, back, verses } = related;
    move({ version, book: place.book, chapter: place.chapter }, { from: place.from, to: place.to });
    setSaid({
      words: nameOf(place.book, place.chapter, Array.from({ length: place.to - place.from + 1 }, (_, n) => place.from + n)),
      stays: true,
      button: { label: `Back to ${of}`, press: () => move({ ...back, version }, { from: verses[0], to: verses[verses.length - 1] }) },
    });
  };

  const before = beside(at, -1);
  const after = beside(at, 1);

  return (
    <aside
      ref={panel}
      tabIndex={-1}
      aria-label="The Bible"
      className="sr-bible"
      data-study-bible
      data-size={size}
      onKeyDown={(e) => { if (e.key === 'Escape') { e.stopPropagation(); onClose(); } }}
    >
      {/* Dragged or tapped, for a finger; the button beside the chapter does the
          same for everybody else. It never closes the sheet: a swipe that meant
          to scroll must not lose somebody's place. */}
      <div
        aria-hidden
        className="sr-bible-grab"
        onPointerDown={(e) => {
          const sheet = panel.current;
          if (!sheet) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          drag.current = { y: e.clientY, tall: sheet.offsetHeight, now: 0 };
        }}
        onPointerMove={(e) => {
          if (!drag.current || !panel.current) return;
          drag.current.now = drag.current.y - e.clientY;
          panel.current.style.height = `${Math.max(180, drag.current.tall + drag.current.now)}px`;
        }}
        onPointerUp={() => letGo(true)}
        onPointerCancel={() => letGo(false)}
      />
      <div className="sr-bible-head">
        <div className="sr-bible-row sr-bible-row--find">
          <div role="group" aria-label="Which translation" className="sr-seg sr-bible-versions">
            {(Object.keys(VERSIONS) as Version[]).map((v) => (
              <button
                key={v}
                type="button"
                className="tap-sm"
                aria-pressed={version === v}
                aria-label={`${VERSIONS[v].short}, ${VERSIONS[v].name}`}
                title={`${VERSIONS[v].name}. ${VERSIONS[v].about}.`}
                onClick={() => { setResults(null); setRelated(null); setAt({ ...at, version: v }); }}
              >
                {VERSIONS[v].short}
              </button>
            ))}
          </div>
          <form role="search" className="sr-search sr-bible-find" onSubmit={find}>
            <SearchGlyph size={18} />
            <input
              type="search"
              enterKeyHint="search"
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              placeholder="Verse or word"
              aria-label="Find a place or a word in the Bible"
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
              maxLength={80}
            />
          </form>
          <button type="button" className="sr-icon-btn tap-sm shrink-0" onClick={onClose} aria-label="Close the Bible">
            <CloseGlyph size={20} />
          </button>
        </div>
        <div className="sr-bible-row">
          <button type="button" className="sr-icon-btn sr-bible-extra tap-sm shrink-0" disabled={!before} onClick={() => before && move(before)} aria-label="The chapter before">
            <ChevronLeftGlyph size={22} />
          </button>
          <select
            className="sr-bible-select sr-bible-select--book"
            aria-label="Book"
            value={at.book}
            onChange={(e) => move({ version, book: e.target.value, chapter: 1 })}
          >
            <optgroup label="Old Testament">
              {BOOKS.slice(0, 39).map((b) => <option key={b.code} value={b.code}>{b.name}</option>)}
            </optgroup>
            <optgroup label="New Testament">
              {BOOKS.slice(39).map((b) => <option key={b.code} value={b.code}>{b.name}</option>)}
            </optgroup>
          </select>
          <select
            className="sr-bible-select"
            aria-label="Chapter"
            value={at.chapter}
            onChange={(e) => move({ ...at, chapter: Number(e.target.value) })}
          >
            {Array.from({ length: bookOf(at.book).chapters }, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}
          </select>
          <button type="button" className="sr-icon-btn sr-bible-next sr-bible-extra tap-sm shrink-0" disabled={!after} onClick={() => after && move(after)} aria-label="The next chapter">
            <ChevronLeftGlyph size={22} />
          </button>
          <button
            type="button"
            className="sr-icon-btn sr-bible-size tap-sm shrink-0"
            onClick={() => resize(size === 'big' ? 'small' : 'big')}
            aria-label={size === 'big' ? 'Make the Bible smaller, to see your page' : 'Make the Bible bigger'}
          >
            <ChevronLeftGlyph size={22} />
          </button>
          <button type="button" className="sr-icon-btn sr-bible-close-small tap-sm shrink-0" onClick={onClose} aria-label="Close the Bible">
            <CloseGlyph size={20} />
          </button>
        </div>
      </div>

      <div ref={page} className="sr-bible-page thin-scroll" data-bible-page>
        {results ? (
          <FoundList
            results={results}
            onOpen={(f) => move({ version, book: f.book, chapter: f.chapter }, { from: f.verse, to: f.verse })}
            onBack={() => setResults(null)}
          />
        ) : related ? (
          <RelatedList related={related} version={version} onOpen={openRelated} onBack={() => setRelated(null)} />
        ) : memory && ready && chosen.length ? (
          <div data-bible-memory>
            <button type="button" className="sr-bible-link sr-bible-back tap-sm" onClick={() => setMemory(false)}><ChevronLeftGlyph size={18} /> Back to the chapter</button>
            <h2 className="sr-bible-title">{nameOf(at.book, at.chapter, chosen)}</h2>
            <p className="sr-bible-above">Say it out loud. Tap a gap to see its word.</p>
            <StudyMemory words={chosenWords} />
          </div>
        ) : trouble ? (
          <div className="sr-bible-quiet" role="status">
            <p>{trouble}</p>
            <button type="button" className="sr-bible-button tap-sm mt-4" onClick={() => setAgain((n) => n + 1)}>Try again</button>
          </div>
        ) : !ready ? (
          <p className="sr-bible-quiet" role="status">Opening {here}…</p>
        ) : (
          <>
            <h2 className="sr-bible-title">{here}</h2>
            {text.verses[0] && <p className="sr-bible-above">{flat(text.verses[0])}</p>}
            <div role="group" aria-label={`${here}. Choose verses.`} className="sr-bible-text" data-bible-text>
              {text.verses.map((verse, n) => (n === 0 ? null : (
                <Fragment key={n}>
                  {verse.startsWith('\n') && n > 1 && <span aria-hidden className="sr-verse-gap" />}
                  {text.above[`${at.chapter}:${n}`] && <span className="sr-verse-above">{text.above[`${at.chapter}:${n}`]}</span>}
                  {verse ? (
                    <>
                      <span
                        role="button"
                        tabIndex={cursor === n ? 0 : -1}
                        aria-pressed={picked.includes(n)}
                        data-verse={n}
                        className="sr-verse"
                        onClick={() => toggle(n)}
                        onKeyDown={(e) => onVerseKey(e, n)}
                      >
                        <VerseWords verse={verse} number={n} />
                      </span>
                      {' '}
                    </>
                  ) : (
                    <span className="sr-verse-none" data-verse-none={n}>
                      <sup className="sr-verse-n">{n}</sup>not in this translation{' '}
                    </span>
                  )}
                </Fragment>
              )))}
            </div>
            <div className="sr-bible-foot-note">
              <p>{VERSIONS[version].name}. {VERSIONS[version].about}. In the public domain.</p>
              {kept === BOOKS.length ? (
                <p data-bible-kept>The whole translation is on this device, ready for no signal.</p>
              ) : kept !== null && (
                <button type="button" className="sr-bible-button tap-sm mt-3" disabled={Boolean(busy)} onClick={() => void keepAll()} data-bible-keep>
                  Keep the whole Bible on this device
                </button>
              )}
              {kept !== null && kept < BOOKS.length && <p className="mt-2">So it opens with no signal. It takes about 4 MB.</p>}
            </div>
          </>
        )}
      </div>

      <div className="sr-bible-foot">
        <p className="sr-bible-say" role="status" aria-live="polite">
          <span className="min-w-0 flex-1">
            {busy || said?.words || (ready && chosen.length ? nameOf(at.book, at.chapter, chosen) : 'Tap a verse to choose it.')}
          </span>
          {!busy && said?.button && (
            <button type="button" className="sr-bible-link tap-sm" onClick={said.button.press}>{said.button.label}</button>
          )}
          {!busy && !said && !memory && !related && !results && chosen.length > 0 && (
            <button type="button" className="sr-bible-link tap-sm" onClick={() => setPicked([])}>Clear</button>
          )}
        </p>
        {ready && chosen.length > 0 && !results && !related && (
          <div className="sr-bible-actions">
            <button type="button" className="sr-bible-button sr-bible-button--main tap-sm" onClick={add}>Add to my page</button>
            <button type="button" className="sr-bible-button sr-bible-extra tap-sm" onClick={() => void copy()}>Copy</button>
            <button type="button" className="sr-bible-button tap-sm" onClick={later}>Review later</button>
            {!memory && <button type="button" className="sr-bible-button sr-bible-extra tap-sm" onClick={() => void showRelated()} data-bible-related-button>Related verses</button>}
            {!memory && <button type="button" className="sr-bible-button sr-bible-extra tap-sm" onClick={() => { setSaid(null); setMemory(true); page.current?.scrollTo({ top: 0 }); }}>From memory</button>}
          </div>
        )}
      </div>
    </aside>
  );
}

/** A verse as it is set in the Bible: its paragraphs, and its lines of poetry. */
function VerseWords({ verse, number }: { verse: string; number: number }) {
  // Splitting on the marks but keeping them: ['', '\t', 'The LORD is...', '\t', 'I shall...'].
  const parts = verse.split(/([\n\t])/);
  let numbered = false;
  return parts.map((part, i) => {
    if (part === '\n') return i > 1 ? <span key={i} className="sr-verse-gap" /> : null;
    if (part === '\t') return <span key={i} className="sr-verse-line" />;
    if (!part) return null;
    const first = !numbered;
    numbered = true;
    return <Fragment key={i}>{first && <sup className="sr-verse-n">{number}</sup>}{part}</Fragment>;
  });
}

/** The places come at once; each one's words when its book has been read. */
function RelatedList({ related, version, onOpen, onBack }: { related: Related; version: Version; onOpen: (p: Required<Place>) => void; onBack: () => void }) {
  const [words, setWords] = useState<Record<number, string>>({});
  useEffect(() => {
    let current = true;
    setWords({});
    related.places.forEach((p, i) => {
      readBook(version, p.book).then((book) => {
        const said = (book.c[p.chapter - 1] ?? []).slice(p.from, p.to + 1).filter(Boolean).map(flat).join(' ');
        // A long passage is cut at a word; the whole of it is one tap away.
        return said.length > 220 ? `${said.slice(0, 220).replace(/\s+\S*$/, '')}…` : said || 'Not in this translation.';
      }, () => 'Not on this device yet. Open it once with a signal.').then((said) => { if (current) setWords((was) => ({ ...was, [i]: said })); });
    });
    return () => { current = false; };
  }, [related, version]);
  return (
    <div data-bible-related>
      <button type="button" className="sr-bible-link sr-bible-back tap-sm" onClick={onBack}><ChevronLeftGlyph size={18} /> Back to the chapter</button>
      <h2 className="sr-bible-title">Related to {related.of}</h2>
      <p className="sr-bible-above">Read a few beside it. What does each one add?</p>
      <ul className="sr-bible-results">
        {related.places.map((p, i) => (
          <li key={`${p.book}${p.chapter}:${p.from}-${p.to}`}>
            <button type="button" onClick={() => onOpen(p)}>
              <span className="sr-bible-ref">{nameOf(p.book, p.chapter, Array.from({ length: p.to - p.from + 1 }, (_, n) => p.from + n))}</span>
              <span className="sr-bible-snip">{words[i] ?? '…'}</span>
            </button>
          </li>
        ))}
      </ul>
      <p className="sr-bible-foot-note">
        Readers voted these the closest. From OpenBible.info, CC BY 4.0, shortened.
      </p>
    </div>
  );
}

function FoundList({ results, onOpen, onBack }: { results: Results; onOpen: (f: Found) => void; onBack: () => void }) {
  const { typed, found, total } = results;
  return (
    <div data-bible-found>
      <button type="button" className="sr-bible-link sr-bible-back tap-sm" onClick={onBack}><ChevronLeftGlyph size={18} /> Back to the chapter</button>
      <h2 className="sr-bible-title">
        {total === 0 ? `Nothing for “${typed}”` : `${total.toLocaleString()} ${total === 1 ? 'verse' : 'verses'} with “${typed}”`}
      </h2>
      {total === 0 && <p className="sr-bible-above">Try one or two words from the verse, or the other translation. The two use different words.</p>}
      {total > FOUND_MAX && <p className="sr-bible-above">The first {FOUND_MAX} are here. Another word narrows it.</p>}
      <ul className="sr-bible-results">
        {found.map((f) => (
          <li key={`${f.book}${f.chapter}:${f.verse}`}>
            <button type="button" onClick={() => onOpen(f)}>
              <span className="sr-bible-ref">{nameOf(f.book, f.chapter, [f.verse])}</span>
              <span className="sr-bible-snip">{f.words}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
