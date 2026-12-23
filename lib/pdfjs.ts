'use client';

// pdf.js (Mozilla, Apache-2.0), loaded the first time somebody opens a PDF and
// never before. The worker is a file on this site (the policy allows workers
// from 'self'), so nothing is fetched from anywhere else and no part of a PDF
// leaves the phone. Shared by the Music room and the Library's reader.

/**
 * How a PDF whose pages will be drawn is opened. pdf.js unpacks fax-style and
 * JPEG 2000 pictures, which most scans are, with WebAssembly; the policy does
 * not allow that, and without these two it drew such pages blank and said
 * nothing. The plain JavaScript decoders come from this site
 * (scripts/pdf-decoders.mjs).
 */
const pictures = () => ({ useWasm: false, wasmUrl: new URL('/pdfjs/', location.origin).toString() });

/** A few bytes can claim a picture of any size. A page of A4 at 600 dots to the inch is 35 million. */
const LARGEST_PICTURE = 50_000_000;

interface Opener {
  PDFWorker: new () => { destroy(): void };
  getDocument(src: Record<string, unknown>): { promise: Promise<unknown>; destroy(): Promise<void> };
}

/**
 * Open a PDF whose pages will be drawn. `end` stops it at once: the thread is
 * ours, because pdf.js on its own first asks the thread to finish, and one
 * stuck in a broken picture never answers.
 */
export function openPdf<Doc>(pdfjs: unknown, data: Uint8Array): { doc: Promise<Doc>; end: () => void } {
  const { PDFWorker, getDocument } = pdfjs as Opener;
  const worker = new PDFWorker();
  const task = getDocument({
    data, worker, isEvalSupported: false, enableXfa: false, useSystemFonts: true, ...pictures(), maxImageSize: LARGEST_PICTURE,
    disableAutoFetch: true, disableStream: true, verbosity: 0,
  });
  return {
    doc: task.promise as Promise<Doc>,
    end: () => { void task.destroy().catch(() => {}); worker.destroy(); },
  };
}

let loading: Promise<unknown> | null = null;

export function loadPdfJs<T>(): Promise<T> {
  loading ??= import('pdfjs-dist/legacy/build/pdf.mjs')
    .then((pdfjs) => {
      pdfjs.GlobalWorkerOptions.workerSrc = new URL('pdfjs-dist/legacy/build/pdf.worker.min.mjs', import.meta.url).toString();
      return pdfjs;
    })
    .catch((cause) => {
      // A dropped connection must not leave the reader unable to try again.
      loading = null;
      throw cause;
    });
  return loading as Promise<T>;
}
