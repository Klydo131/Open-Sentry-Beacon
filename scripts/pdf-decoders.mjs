// Puts pdf.js's picture decoders where the app itself serves them.
//
// WHY. Most scanned PDFs hold their pages the way a fax does (CCITT or JBIG2),
// and some as JPEG 2000. pdf.js unpacks those with WebAssembly, which this
// app's security policy does not allow (next.config.mjs), and when it cannot,
// it draws the page BLANK and says nothing. Found on 23 December 2026 with an
// old hymnal page: white paper in the Library and in the Music room alike.
//
// pdf.js ships the same decoders as plain JavaScript for exactly this. They
// are copied out of the installed package into public/pdfjs/ before every
// build and every dev server, so they are always the version the reader
// expects, and lib/pdfjs.ts says where they are. A phone fetches one the first
// time it opens a PDF that needs it, from this site and nowhere else. The
// policy is not touched.
//
//   node scripts/pdf-decoders.mjs

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const from = path.join(root, 'node_modules/pdfjs-dist/wasm');
if (!fs.existsSync(from)) {
  console.log('pdf-decoders: pdfjs-dist is not installed; nothing copied.');
  process.exit(0);
}
// Each goes with its licences: the decoder's own, and pdf.js's for its wrapping.
const FILES = [
  'jbig2_nowasm_fallback.js', 'LICENSE_JBIG2', 'LICENSE_PDFJS_JBIG2',
  'openjpeg_nowasm_fallback.js', 'LICENSE_OPENJPEG', 'LICENSE_PDFJS_OPENJPEG',
];
const to = path.join(root, 'public/pdfjs');
fs.rmSync(to, { recursive: true, force: true });
fs.mkdirSync(to, { recursive: true });
for (const f of FILES) {
  // A new pdf.js that names them otherwise must stop the build, not blank every scan again.
  if (!fs.existsSync(path.join(from, f))) throw new Error(`pdf-decoders: pdfjs-dist has no wasm/${f} any more; scanned PDFs would open blank.`);
  fs.copyFileSync(path.join(from, f), path.join(to, /^LICENSE/.test(f) ? `${f}.txt` : f));
}
console.log(`pdf-decoders: ${FILES.length} files in public/pdfjs`);
