'use client';

// Opening a score file somebody chose: the one way into lib/music/musicxml.ts
// from a browser. Checks the kind and size first, unzips a .mxl
// (lib/music/zip.ts), parses with the browser's own XML parser, and hands the
// tree to readScore. A PDF goes to lib/music/pdf-read.ts, loaded only then.
// Every refusal is a sentence a person can act on.

import { readScore, refuseHostileText, ScoreError, type Score, type XmlNode } from '@/lib/music/musicxml';
import type { PdfPlaces } from '@/lib/music/pdf-score';
import type { SheetSource } from '@/lib/music/sheet-map';
import { scoreFromMxl } from '@/lib/music/zip';

/** A score file on the phone. A hymn in MusicXML is about 100 KB; .mxl about 15 KB. */
export const MAX_SCORE_BYTES = 3 * 1024 * 1024;
/** A music PDF: a hymn is about 50 KB, a cantata's full score a few MB. */
export const MAX_PDF_BYTES = 12 * 1024 * 1024;

export const SCORE_ACCEPT = '.musicxml,.xml,.mxl,.pdf,application/vnd.recordare.musicxml+xml,application/vnd.recordare.musicxml,application/pdf';

export const PDF_MIME = 'application/pdf';

export function isScoreName(name: string): boolean {
  return /\.(musicxml|xml|mxl|pdf)$/i.test(name);
}

const isPdfName = (name: string) => /\.pdf$/i.test(name);

/** Read a music PDF. Its bytes are handed over to pdf.js, so a copy goes. */
export async function scoreFromPdfBytes(bytes: Uint8Array, title: string): Promise<{ score: Score; uneven: number; places: PdfPlaces }> {
  const { scoreFromPdf } = await import('@/lib/music/pdf-read');
  const { score, report, places } = await scoreFromPdf(bytes.slice(), title);
  return { score, uneven: report.unevenBars, places };
}

/** The browser's element, as the small shape the reader walks. */
function adapt(el: Element): XmlNode {
  return {
    name: el.localName,
    attr: (name) => el.getAttribute(name),
    kids: Array.from(el.children, adapt),
    text: el.textContent ?? '',
  };
}

/** Parse MusicXML text into a Score. */
export function scoreFromText(text: string, title: string): Score {
  refuseHostileText(text);
  const doc = new DOMParser().parseFromString(text, 'application/xml');
  if (doc.getElementsByTagName('parsererror').length) {
    throw new ScoreError('This file could not be read as MusicXML. Export it again from your notation program.');
  }
  return readScore(adapt(doc.documentElement), title);
}

export interface ReadScore {
  /** Null when a PDF's notes could not be read: it is kept as pages to read from. */
  score: Score | null;
  keep: Blob;
  /** Its page to show: the PDF itself, or the MusicXML to draw. */
  sheet?: SheetSource;
  uneven: number;
  /** Why the notes could not be read. */
  why?: string;
}

/**
 * A PDF as a score, or as pages alone when its notes cannot be read (a scan,
 * a photo, a music font the reader does not know). Throws only for a file
 * that is not a PDF at all or will not open.
 */
export async function readPdf(blob: Blob, title: string): Promise<ReadScore> {
  try {
    const { score, uneven, places } = await scoreFromPdfBytes(new Uint8Array(await blob.arrayBuffer()), title);
    return { score, keep: blob, uneven, sheet: { kind: 'pdf', blob, places } };
  } catch (cause) {
    if (!(cause instanceof Error)) throw new ScoreError('This PDF could not be read.');
    if (cause.name !== 'PdfScoreError') throw new ScoreError(cause.message);
    return { score: null, keep: blob, uneven: 0, why: cause.message };
  }
}

/**
 * Read a chosen file into a Score, or throw ScoreError. `keep` is what the
 * room stores: a MusicXML score's text, or the PDF itself, read again each
 * time it is opened.
 */
export async function readScoreFile(file: File): Promise<ReadScore> {
  if (!isScoreName(file.name)) {
    throw new ScoreError('Choose a score: a MusicXML file (.musicxml, .xml or .mxl) or a PDF from a notation program.');
  }
  const title = file.name.replace(/\.(musicxml|xml|mxl|pdf)$/i, '').slice(0, 80) || 'Untitled piece';
  if (isPdfName(file.name)) {
    if (file.size > MAX_PDF_BYTES) {
      throw new ScoreError('This PDF is larger than 12 MB, which is more than the room reads on a phone. Check it is the right file.');
    }
    return readPdf(new Blob([file], { type: PDF_MIME }), title);
  }
  if (file.size > MAX_SCORE_BYTES) {
    throw new ScoreError('This score is larger than 3 MB, which is more than a choir score ever is. Check it is the right file.');
  }
  const bytes = new Uint8Array(await file.arrayBuffer());
  let text: string;
  try {
    text = /\.mxl$/i.test(file.name) ? await scoreFromMxl(bytes) : new TextDecoder().decode(bytes);
  } catch (cause) {
    throw new ScoreError(cause instanceof Error ? cause.message : 'This file could not be opened.');
  }
  return { score: scoreFromText(text, title), keep: new Blob([text], { type: 'text/xml' }), sheet: { kind: 'xml', text }, uneven: 0 };
}
