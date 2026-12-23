'use client';

// Reading a book in the Study Room: choose a PDF, read it as a book, as words or
// as a scroll (components/PdfReader.tsx), and turn what you read into something
// kept: what it means in your own words goes to a page of notes for that book,
// and a question about it goes to Review.
//
// THE FILE STAYS ON THIS DEVICE, in My Files, where it already may be. A study
// room holds small things in the church's database (lib/study/blob-source.ts);
// a whole book is not one of them.

import dynamic from 'next/dynamic';
import { useEffect, useId, useRef, useState } from 'react';
import type { PassageTool } from '@/components/PdfWords';
import { FRONT_MAX } from '@/lib/study/review';
import { getBlob, humanSize, listMedia, newMediaId, prepareMediaStorage, putMedia, type MediaMeta } from '@/lib/localMedia';
import { humanError } from '@/lib/live/errors';

const PdfReader = dynamic(() => import('@/components/PdfReader').then((m) => m.PdfReader), { ssr: false });

const isPdf = (m: { mime?: string; title: string }) => m.mime === 'application/pdf' || /\.pdf$/i.test(m.title);

/** The way in, on the shelf beside Review. */
export function StudyReadingStrip({ onOpen }: { onOpen: () => void }) {
  return (
    <button type="button" className="sr-review-strip" data-study-reading-strip onClick={onOpen}>
      <span aria-hidden className="sr-reading-mark" />
      <span className="min-w-0 flex-1">
        <span className="sr-start-title block">Read</span>
        <span className="sr-review-about">A book or a PDF, with pages that turn</span>
      </span>
    </button>
  );
}

function SayIt({ passage, onSave, onCancel }: {
  passage: string;
  /** Null when it is kept; else why not, with the words left in the box. */
  onSave: (words: string) => Promise<string | null>;
  onCancel: () => void;
}) {
  const [words, setWords] = useState('');
  const [busy, setBusy] = useState(false);
  const [why, setWhy] = useState('');
  const box = useRef<HTMLTextAreaElement>(null);
  const id = useId();
  useEffect(() => { box.current?.focus(); }, [passage]);
  return (
    <form onSubmit={(e) => { e.preventDefault(); if (!words.trim() || busy) return; setBusy(true); setWhy(''); void onSave(words.trim()).then((no) => { if (no) { setWhy(no); setBusy(false); } }); }} data-say-it>
      <label className="pdf-ask-label" htmlFor={id}>What is this saying? Why does it matter?</label>
      <textarea ref={box} id={id} rows={3} maxLength={4000} value={words} onChange={(e) => setWords(e.target.value)} placeholder="In your own words" className="pdf-ask-box" />
      {why && <p role="alert" className="mb-3 text-[15px] font-semibold">{why}</p>}
      <div className="flex flex-wrap gap-2">
        <button type="submit" className="pdf-tool tap" data-main disabled={!words.trim() || busy}>Keep in my notes</button>
        <button type="button" className="pdf-tool tap" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}

function AskLater({ onSave, onCancel }: { onSave: (q: string, a: string) => void; onCancel: () => void }) {
  const [q, setQ] = useState('');
  const [a, setA] = useState('');
  const box = useRef<HTMLTextAreaElement>(null);
  const id = useId();
  useEffect(() => { box.current?.focus(); }, []);
  const ready = Boolean(q.trim() && a.trim());
  return (
    <form onSubmit={(e) => { e.preventDefault(); if (ready) onSave(q.trim(), a.trim()); }} data-ask-passage>
      <label className="pdf-ask-label" htmlFor={`${id}q`}>A question this answers</label>
      <textarea ref={box} id={`${id}q`} rows={2} maxLength={FRONT_MAX} value={q} onChange={(e) => setQ(e.target.value)} className="pdf-ask-box" />
      <label className="pdf-ask-label" htmlFor={`${id}a`}>The answer</label>
      <textarea id={`${id}a`} rows={2} maxLength={1200} value={a} onChange={(e) => setA(e.target.value)} placeholder="In your own words" className="pdf-ask-box" />
      <div className="flex flex-wrap gap-2">
        <button type="submit" className="pdf-tool tap" data-main disabled={!ready}>Ask me later</button>
        <button type="button" className="pdf-tool tap" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}

export function StudyReading({ onNote, onAsk, onNotes, hasNotes }: {
  /** Put this on the book's own page of notes. */
  onNote: (book: string, passage: string, page: number, words: string) => Promise<{ kept: boolean; words: string }>;
  onAsk: (question: string, answer: string) => string;
  /** Open the book's page of notes. */
  onNotes: (book: string) => void;
  hasNotes: (book: string) => boolean;
}) {
  const [books, setBooks] = useState<MediaMeta[] | null>(null);
  const [reading, setReading] = useState<{ id: string; title: string; blob: Blob } | null>(null);
  const [trouble, setTrouble] = useState('');
  const [dragging, setDragging] = useState(false);
  const picker = useRef<HTMLInputElement>(null);
  const refresh = () => listMedia().then((all) => setBooks(all.filter(isPdf)), () => setBooks([]));
  useEffect(() => { void refresh(); }, []);

  const read = async (book: MediaMeta) => {
    const blob = await getBlob(book.id).catch(() => undefined);
    if (blob) { setTrouble(''); setReading({ id: book.id, title: book.title, blob }); } else setTrouble('That file is not on this device any more.');
  };
  const choose = async (file?: File) => {
    if (!file) return;
    if (!isPdf({ mime: file.type, title: file.name })) { setTrouble('That is not a PDF. Choose a file that ends in .pdf.'); return; }
    try {
      const title = file.name.replace(/\.pdf$/i, '');
      const same = books?.find((b) => b.size === file.size && b.title.replace(/\.pdf$/i, '') === title);
      if (same) { await read(same); return; }
      await prepareMediaStorage(file.size);
      const book: MediaMeta = { id: newMediaId(), title, type: 'pdf', mime: 'application/pdf', size: file.size, created_at: new Date().toISOString() };
      await putMedia(book, file);
      await refresh();
      setTrouble('');
      setReading({ id: book.id, title, blob: file });
    } catch (cause) { setTrouble(humanError(cause, 'That PDF could not be kept on this device.')); }
    // Emptied last, so the same file can be chosen again: Safari gives up on a
    // file whose input is emptied before it has been read.
    finally { if (picker.current) picker.current.value = ''; }
  };

  const tools: PassageTool[] = reading ? [
    {
      id: 'say', label: 'Say what it means',
      form: (passage, page, done) => <SayIt passage={passage} onCancel={() => done()} onSave={async (words) => { const answer = await onNote(reading.title, passage, page, words); if (!answer.kept) return answer.words; done(answer.words); return null; }} />,
    },
    {
      id: 'ask', label: 'Ask me later',
      form: (_, page, done) => <AskLater onCancel={() => done()} onSave={(q, a) => done(onAsk(q, `${a}\n${reading.title.replace(/\.pdf$/i, '').slice(0, 120)}, page ${page}`))} />,
    },
  ] : [];

  return (
    <div
      className="sr-review sr-reading"
      data-study-reading
      data-dragging={dragging || undefined}
      onDragOver={(e) => { if (e.dataTransfer.types.includes('Files')) { e.preventDefault(); setDragging(true); } }}
      onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDragging(false); }}
      onDrop={(e) => { e.preventDefault(); setDragging(false); void choose(e.dataTransfer.files?.[0]); }}
    >
      <h1 className="sr-title">Read</h1>
      <p className="sr-subtitle mt-1">Turn the pages like a book. Tap Words for large print, then tap a paragraph to say what it means.</p>
      {trouble && <p role="alert" className="sr-note sr-note--trouble mt-4">{trouble}</p>}
      <input ref={picker} type="file" accept="application/pdf,.pdf" className="sr-only" tabIndex={-1} aria-hidden data-pdf-picker onChange={(e) => { void choose(e.target.files?.[0]); }} />
      <button type="button" className="sr-bible-button sr-bible-button--main tap mt-5" onClick={() => picker.current?.click()}>Choose a PDF</button>
      <span className="sr-row-meta sr-reading-drop">or drop one here</span>
      <p className="sr-row-meta mt-2">It stays on this device, in My Files, for whoever uses this device. Nothing is uploaded.</p>
      {books && books.length > 0 && (
        <>
          <h2 className="sr-start-head mt-8">On this device</h2>
          <ul className="sr-reading-books">
            {books.map((b) => (
              <li key={b.id} className="sr-group flex items-center gap-2 px-4 py-2">
                <button type="button" className="min-w-0 flex-1 py-2 text-left" onClick={() => void read(b)} data-read-book>
                  <span className="sr-kept-front">{b.title}</span>
                  <span className="sr-row-meta">{humanSize(b.size)}</span>
                </button>
                {hasNotes(b.title) && <button type="button" className="sr-bible-button tap-sm shrink-0" aria-label={`My notes on ${b.title}`} onClick={() => onNotes(b.title)}>My notes</button>}
              </li>
            ))}
          </ul>
        </>
      )}
      {reading && <PdfReader blob={reading.blob} title={reading.title} bookId={reading.id} tools={tools} onClose={() => setReading(null)} />}
    </div>
  );
}
