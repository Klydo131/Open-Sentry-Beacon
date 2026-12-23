'use client';

// The Pieces folder: the choir's music, kept on this phone. Two kinds:
//
//   a clean page, made from a photo by the scanner (components/music/PageScanner)
//   a score, opened to see and hear every part (ScoreView): a MusicXML file,
//   or a PDF: from a notation program, read exactly (lib/music/pdf-read.ts),
//   or a scan, read from its picture (lib/music/picture-read.ts)
//
// Kept in the room's own store (lib/music/pieces.ts), apart from My Files.
// A saved score is checked again every time it is opened, exactly as when it
// was first chosen: what is on the phone is trusted no more than a new file.
// A PDF is kept as itself and read again each time; a scan, which takes
// seconds a page, is read once and what was seen is kept beside it.

import { useCallback, useEffect, useRef, useState } from 'react';
import { Button, Card, EmptyState } from '@/components/ui';
import { PageScanner } from '@/components/music/PageScanner';
import { PdfReader } from '@/components/PdfReader';
import type { ConductSet } from '@/components/music/PieceExplained';
import { ScoreView } from '@/components/music/ScoreView';
import { deletePiece, keepReading, keptReading, listPieces, pieceBlob, savePiece, type Piece } from '@/lib/music/pieces';
import { PDF_MIME, SCORE_ACCEPT, readPdf, readScoreFile, scoreFromText } from '@/lib/music/score-file';
import { SHELF, shelfFile, type ShelfPiece } from '@/lib/music/shelf';
import { humanSize } from '@/lib/localMedia';
import { downloadBlob } from '@/lib/pdf';
import type { Score } from '@/lib/music/musicxml';
import type { SheetSource } from '@/lib/music/sheet-map';

type Open =
  | { kind: 'page'; piece: Piece; blob: Blob; url: string }
  /** A PDF whose notes could not be read: its pages, to read from. */
  | { kind: 'pdf'; piece: Piece; blob: Blob; note?: string }
  | { kind: 'score'; piece: Piece; score: Score; sheet?: SheetSource; note?: string };

/** What a person should know about notes read from a PDF's print. */
function pdfNote(uneven: number): string {
  const check = uneven === 0
    ? 'Check it against the page before the choir learns from it.'
    : `${uneven} ${uneven === 1 ? 'bar did' : 'bars did'} not add up to the time signature: check ${uneven === 1 ? 'it' : 'them'} against the page.`;
  return `Read from the PDF’s printed notes, on this phone. ${check}`;
}

/** The same for notes read from a picture, which is never as sure. */
function pictureNote(uneven: number, bars: number, timed: boolean): string {
  const check = !timed
    ? 'No time signature was found on it, so its bars could not be checked. Listen with the page in front of you.'
    : uneven === 0
    ? 'Every bar adds up, but a wrong note can still add up: listen with the page in front of you.'
    : `${uneven} of ${bars} bars did not add up to the time signature, so expect mistakes there. Listen with the page in front of you.`;
  return `Read from a picture of the page, on this phone. ${check}`;
}

/** How far the reading of a scan is. */
interface Reading { title: string; done: number; page: number; pages: number }

const KIND_LABEL: Record<Piece['kind'], string> = { page: 'Clean page', score: 'Score' };

export function PiecesPanel({ onConduct }: { onConduct?: (set: ConductSet) => void } = {}) {
  const scoreRef = useRef<HTMLInputElement>(null);
  const [pieces, setPieces] = useState<Piece[] | null>(null);
  const [scanning, setScanning] = useState(false);
  const [open, setOpen] = useState<Open | null>(null);
  const [confirming, setConfirming] = useState('');
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [reading, setReading] = useState<Reading | null>(null);
  const stopReading = useRef<AbortController | null>(null);
  // Leaving the folder stops it: a phone's battery is not spent on a screen nobody is at.
  const here = useRef(true);
  useEffect(() => { here.current = true; return () => { here.current = false; stopReading.current?.abort(); }; }, []);

  const refresh = useCallback(async () => {
    try {
      setPieces(await listPieces());
    } catch {
      setPieces([]);
      setError('This phone would not open the room’s saved pieces. Private browsing can block it.');
    }
  }, []);
  useEffect(() => { void refresh(); }, [refresh]);

  // An open page's address is let go when it closes.
  useEffect(() => () => { if (open?.kind === 'page') URL.revokeObjectURL(open.url); }, [open]);

  /** Open a scan: read its notes the first time, from what was kept after that. When they cannot be read, its pages. */
  const openPictures = async (piece: Piece, blob: Blob) => {
    try {
      const { readPictures, scoreOfPictures } = await import('@/lib/music/picture-read');
      let pages = await keptReading(piece.id).catch(() => undefined);
      if (!here.current) return;
      if (!pages) {
        const stop = new AbortController();
        stopReading.current = stop;
        setReading({ title: piece.title, done: 0, page: 1, pages: 1 });
        pages = await readPictures(blob, (done, page, count) => setReading({ title: piece.title, done, page, pages: count }), stop.signal);
        // Kept if there is room for it; if not, it is read again next time.
        await keepReading(piece.id, pages).catch(() => {});
      }
      const { score, uneven, places, bars } = scoreOfPictures(pages, piece.title);
      setOpen({ kind: 'score', piece, score: { ...score, title: piece.title }, sheet: { kind: 'pdf', blob, places }, note: pictureNote(uneven, bars, !!score.time) });
    } catch (e) {
      const stopped = e instanceof DOMException && e.name === 'AbortError';
      // Said above the pages, where the person is looking.
      const note = stopped ? undefined : `These pages are here to read, but they do not play. ${e instanceof Error ? e.message : ''}`.trim();
      setOpen({ kind: 'pdf', piece, blob, note });
    } finally {
      stopReading.current = null;
      setReading(null);
    }
  };

  /** A photographed page becomes a piece that plays: one PDF, in the place of the picture. */
  const readPages = async (piece: Piece, page: Blob) => {
    setError('');
    setBusy('Getting the page ready…');
    try {
      const { pagesAsPdf, photoOfPage } = await import('@/lib/music/page-pdf');
      const blob = pagesAsPdf([await photoOfPage(page)]);
      const made = await savePiece('score', piece.title, blob);
      await deletePiece(piece.id);
      setOpen(null);
      await refresh();
      setBusy('');
      await openPictures(made, blob);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'The page could not be read.');
    } finally {
      setBusy('');
    }
  };

  /** One from the shelf: opened like anybody's own file, and only kept once. */
  const tryPiece = async (item: ShelfPiece) => {
    const mine = pieces?.find((p) => p.title === item.title && p.mime === PDF_MIME);
    if (mine) { await openPiece(mine); return; }
    setError('');
    setBusy('Getting the music…');
    try {
      await openFile(await shelfFile(item), item.title);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'This piece could not be opened.');
      setBusy('');
    }
  };

  /** Cleared as it opens, so the same file can be chosen twice, and never while one is being read. */
  const pickScore = () => {
    if (!scoreRef.current) return;
    scoreRef.current.value = '';
    scoreRef.current.click();
  };

  const chooseScore = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) await openFile(file);
  };

  const openFile = async (file: File, title?: string) => {
    setError('');
    const pdf = /\.pdf$/i.test(file.name);
    setBusy(pdf ? 'Reading the PDF…' : 'Opening the score…');
    try {
      const { score, keep, uneven, sheet } = await readScoreFile(file);
      const piece = await savePiece('score', title ?? score?.title ?? file.name.replace(/\.pdf$/i, ''), keep);
      await refresh();
      // Its notes are not characters, so they are read from the picture.
      if (!score) await openPictures(piece, keep);
      else setOpen({ kind: 'score', piece, score: { ...score, title: piece.title }, sheet, note: pdf ? pdfNote(uneven) : undefined });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'This score could not be opened.');
    } finally {
      setBusy('');
    }
  };

  const openPiece = async (piece: Piece) => {
    setError('');
    try {
      const blob = await pieceBlob(piece.id);
      if (!blob) throw new Error('This piece is no longer on this phone.');
      if (piece.kind === 'score' && piece.mime === PDF_MIME) {
        setBusy('Reading the PDF…');
        const { score, uneven, sheet } = await readPdf(blob, piece.title);
        if (score) setOpen({ kind: 'score', piece, score: { ...score, title: piece.title }, sheet, note: pdfNote(uneven) });
        else await openPictures(piece, blob);
      } else if (piece.kind === 'score') {
        const text = await blob.text();
        setOpen({ kind: 'score', piece, score: scoreFromText(text, piece.title), sheet: { kind: 'xml', text } });
      } else {
        setOpen({ kind: 'page', piece, blob, url: URL.createObjectURL(blob) });
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'This piece could not be opened.');
    } finally {
      setBusy('');
    }
  };

  const remove = async (piece: Piece) => {
    if (confirming !== piece.id) { setConfirming(piece.id); return; }
    setConfirming('');
    try {
      await deletePiece(piece.id);
      if (open?.piece.id === piece.id) setOpen(null);
      await refresh();
    } catch {
      setError('This phone would not delete it. Try again.');
    }
  };

  if (reading) {
    const percent = Math.round(reading.done * 100);
    return (
      <section className="stage p-5" data-panel="piece-reading">
        <h2 className="break-words text-xl font-extrabold">{reading.title}</h2>
        <p role="status" className="mt-2 text-sm font-semibold">
          Finding the notes on page {reading.page} of {reading.pages}
        </p>
        <div role="progressbar" aria-label="Reading the notes" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100} className="reading-bar mt-4">
          <span style={{ width: `${Math.max(4, percent)}%` }} />
        </div>
        <p className="mt-3 text-sm opacity-90">It happens on this phone, once. Next time it opens at once.</p>
        <div className="mt-4"><Button variant="ghost" onClick={() => stopReading.current?.abort()}>Just show the pages</Button></div>
      </section>
    );
  }

  if (scanning) {
    return (
      <PageScanner
        onCancel={() => setScanning(false)}
        onSaved={(piece) => { setScanning(false); void refresh().then(() => openPiece(piece)); }}
      />
    );
  }

  if (open?.kind === 'score') return <ScoreView score={open.score} sheet={open.sheet} piece={open.piece.id} note={open.note} onClose={() => setOpen(null)} onConduct={onConduct} />;

  if (open?.kind === 'pdf') return <PdfReader blob={open.blob} title={open.piece.title} note={open.note} onClose={() => setOpen(null)} />;

  if (open?.kind === 'page') {
    return (
      <Card className="p-5" data-panel="piece-page">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <h2 className="min-w-0 break-words text-xl font-bold text-navy">{open.piece.title}</h2>
          <div className="flex flex-wrap gap-2">
            <Button variant="gold" onClick={() => void readPages(open.piece, open.blob)} disabled={!!busy}>🎵 Read its notes and play</Button>
            <Button variant="ghost" onClick={() => downloadBlob(open.blob, `${open.piece.title}.png`)}>Download</Button>
            <Button variant="ghost" onClick={() => setOpen(null)}>Close</Button>
          </div>
        </div>
        {busy && <p role="status" className="mt-3 text-sm font-semibold text-navy">{busy}</p>}
        {error && <p role="alert" className="mt-3 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900 ring-1 ring-amber-200">{error}</p>}
        <img src={open.url} alt={open.piece.title} className="mx-auto mt-4 w-full max-w-3xl rounded-xl ring-1 ring-navy/10" />
      </Card>
    );
  }

  return (
    <div className="space-y-5" data-music-pieces>
      <section className="stage p-4" data-pieces-stage>
        <h2 className="text-xl font-extrabold">Your music, and it plays</h2>
        <input
          ref={scoreRef}
          type="file"
          accept={SCORE_ACCEPT}
          onChange={chooseScore}
          className="hidden"
          tabIndex={-1}
          aria-hidden
          data-score-input
        />
        <div className="mt-3 grid grid-cols-2 gap-3">
          <button type="button" className="piece-way" style={{ ['--tile' as string]: 'var(--lilac)' }} onClick={() => pickScore()} disabled={!!busy}>
            🎼 Open a score or PDF<small>It plays, and teaches you your part</small>
          </button>
          <button type="button" className="piece-way" style={{ ['--tile' as string]: 'var(--lemon)' }} onClick={() => setScanning(true)}>
            📷 Scan a page<small>From paper to a tune you can play</small>
          </button>
        </div>
        <p className="mt-3 text-sm opacity-90">
          Plays MusicXML, music PDFs, and scans or photos of printed music. A scan is read from its picture, so check it by ear.
        </p>
        {busy && <p role="status" className="mt-3 text-sm font-semibold">{busy}</p>}
        {error && <p role="alert" className="mt-3 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900 ring-1 ring-amber-200">{error}</p>}
      </section>

      <section aria-labelledby="shelf-title" data-piece-shelf>
        <h2 id="shelf-title" className="text-lg font-extrabold text-navy">Try these</h2>
        <div className="shelf mt-2" role="group" aria-labelledby="shelf-title">
          {SHELF.map((item) => (
            <button key={item.file} type="button" className="shelf-piece" data-scan={item.scan ? '' : undefined} onClick={() => void tryPiece(item)} disabled={!!busy}>
              <img src={`/music/${item.file}.png`} alt="" width={320} height={230} loading="lazy" decoding="async" />
              <b>{item.title}</b><small>{item.what}</small>
            </button>
          ))}
        </div>
        <p className="mt-2 text-xs text-slate-600">
          Free to copy and perform. <a className="underline" href="/music/CREDITS.txt" target="_blank" rel="noreferrer">Where they come from</a>
        </p>
      </section>

      {pieces === null ? null : pieces.length === 0 ? (
        <EmptyState title="No pieces yet" hint="Scan a page or open a score file, and it is kept here on this phone." />
      ) : (
        <ul className="grid gap-3 lg:grid-cols-2" data-piece-list>
          {pieces.map((piece) => (
            <li key={piece.id}>
              <Card className="flex flex-wrap items-center gap-3 p-4">
                <span className="piece-cover" style={{ ['--tile' as string]: piece.kind === 'score' ? 'var(--lilac)' : 'var(--lemon)' }} aria-hidden>{piece.kind === 'score' ? '🎼' : '📄'}</span>
                <div className="min-w-0 flex-1 basis-48">
                  <p className="truncate font-semibold text-navy">{piece.title}</p>
                  <p className="text-sm text-gray-500">{piece.mime === PDF_MIME ? 'Score from a PDF' : KIND_LABEL[piece.kind]} · {humanSize(piece.size)}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button variant="ghost" className="px-4" onClick={() => void openPiece(piece)} disabled={!!busy}>Open</Button>
                  <button
                    type="button"
                    onClick={() => void remove(piece)}
                    className="rounded-xl px-3 py-2 text-sm font-bold text-red-700 underline"
                  >
                    {confirming === piece.id ? 'Tap again to delete' : 'Delete'}
                  </button>
                </div>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
