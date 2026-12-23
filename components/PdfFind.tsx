'use client';

// Finding your way in a PDF: a word, a chapter, a page you marked, or a page
// number. One sheet, one button to open it.

import { useEffect, useRef, useState } from 'react';
import { CloseGlyph, SearchGlyph } from '@/components/Glyph';
import { contentsOf, lookThrough, type Entry, type Found, type WordsDoc } from '@/lib/pdf-words';

const MOST = 100;

export function PdfFind({ doc, page, marks, onMark, onGo, onClose }: {
  doc: WordsDoc;
  page: number;
  marks: number[];
  onMark: (page: number) => void;
  /** `look` is the word to show on the page, when that is what was asked for. */
  onGo: (page: number, look?: string) => void;
  onClose: () => void;
}) {
  const [typed, setTyped] = useState('');
  const [found, setFound] = useState<Found[] | null>(null);
  const [state, setState] = useState<{ looked: number; readable: boolean; done: boolean }>({ looked: 0, readable: false, done: true });
  const [contents, setContents] = useState<Entry[] | null>(null);
  const looking = useRef(0);
  const sheet = useRef<HTMLDivElement>(null);
  const start = useRef(page);

  useEffect(() => {
    let live = true;
    // With a keyboard, ready to type. On a phone that would bring the keyboard up
    // over the contents before anybody asked for it.
    const box = window.matchMedia('(pointer: fine)').matches ? sheet.current?.querySelector('input') : sheet.current;
    box?.focus({ preventScroll: true });
    void contentsOf(doc, () => live).catch(() => []).then((c) => { if (live) setContents(c); });
    return () => { live = false; looking.current += 1; };
  }, [doc]);

  const find = (e: React.FormEvent) => {
    e.preventDefault();
    const look = typed.trim();
    // A number is a page.
    if (/^\d{1,5}$/.test(look) && Number(look) >= 1 && Number(look) <= doc.numPages) { onGo(Number(look)); return; }
    if (look.length < 2) return;
    const mine = ++looking.current;
    const all: Found[] = [];
    setFound([]);
    setState({ looked: 0, readable: false, done: false });
    const live = () => looking.current === mine && all.length < MOST;
    void lookThrough(doc, look, start.current, live, (more, looked, readable) => {
      all.push(...more);
      if (more.length) setFound([...all]);
      setState({ looked, readable, done: false });
    }).catch(() => undefined).then(() => { if (looking.current === mine) setState((s) => ({ ...s, done: true })); });
  };
  const stop = () => { looking.current += 1; setState((s) => ({ ...s, done: true })); };

  return (
    <div className="pdf-sheet" ref={sheet} tabIndex={-1} role="dialog" aria-label="Find in this book" data-pdf-find>
      <div className="flex items-center gap-2">
        <form role="search" onSubmit={find} className="pdf-search">
          <SearchGlyph size={20} />
          <input
            type="search" enterKeyHint="search" autoComplete="off" autoCorrect="off" spellCheck={false} maxLength={80}
            value={typed} onChange={(e) => { setTyped(e.target.value); if (!e.target.value) { stop(); setFound(null); } }}
            placeholder="A word, or a page number" aria-label="A word to find, or a page number"
          />
        </form>
        <button type="button" className="pdf-tool tap" onClick={onClose} aria-label="Close Find"><CloseGlyph size={20} /></button>
      </div>

      {found ? (
        <section aria-label="Where it was found">
          <p role="status" className="pdf-sheet-head">
            {!state.done ? `Looking… ${state.looked} of ${doc.numPages} pages`
              : found.length ? `${found.length}${found.length >= MOST ? ' or more' : ''} ${found.length === 1 ? 'place' : 'places'}`
                : state.readable ? 'Not found in this book.'
                  : 'These pages are photographs, so their words cannot be searched.'}
            {!state.done && <button type="button" className="pdf-tool tap-sm ml-2" onClick={stop}>Stop</button>}
          </p>
          <ul>
            {found.map((f, i) => (
              <li key={i}>
                <button type="button" className="pdf-row" onClick={() => onGo(f.page, typed.trim())}>
                  <span className="min-w-0 flex-1">{f.before}<mark className="pdf-found">{f.match}</mark>{f.after}</span>
                  <span className="pdf-row-page">{f.page}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ) : (
        <>
          <section aria-label="Pages you marked">
            <p className="pdf-sheet-head">Your bookmarks</p>
            <button type="button" className="pdf-tool tap" data-mark-page aria-pressed={marks.includes(page)} onClick={() => onMark(page)}>
              {marks.includes(page) ? `Take the bookmark off page ${page}` : `Bookmark page ${page}`}
            </button>
            {marks.length > 0 && (
              <ul className="mt-2 flex flex-wrap gap-2">
                {marks.map((n) => <li key={n}><button type="button" className="pdf-tool tap" aria-label={`Go to page ${n}, bookmarked`} onClick={() => onGo(n)}>Page {n}</button></li>)}
              </ul>
            )}
          </section>
          <section aria-label="Contents">
            <p className="pdf-sheet-head">Contents</p>
            {contents === null ? null : contents.length === 0 ? (
              <p className="pdf-sheet-none">This PDF has no contents list. Type a page number above to go to it.</p>
            ) : (
              <ul>
                {contents.map((c, i) => (
                  <li key={i}>
                    <button type="button" className="pdf-row" style={{ paddingLeft: 12 + c.depth * 16 }} onClick={() => onGo(c.page)}>
                      <span className="min-w-0 flex-1">{c.title}</span>
                      <span className="pdf-row-page">{c.page}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </div>
  );
}
