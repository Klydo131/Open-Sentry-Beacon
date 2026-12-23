// Photographed pages, put together as one PDF: each page a picture and nothing
// else. A scan is kept this way so that the room treats it like any other
// PDF: the same pages on the screen, the same line that follows the music.
// PDF is a text format; what is written here is the least of it that is valid.

export interface PagePhoto { jpeg: Uint8Array; width: number; height: number }

/** The width of a page of paper, in points: A4. */
const PAPER = 595;

export function pagesAsPdf(pages: PagePhoto[]): Blob {
  const parts: Uint8Array[] = [];
  const starts: number[] = [];
  let at = 0;
  const bytes = (b: Uint8Array) => { parts.push(b); at += b.length; };
  const text = (s: string) => bytes(new TextEncoder().encode(s));
  const object = (n: number, body: string, stream?: Uint8Array) => {
    starts[n] = at;
    text(`${n} 0 obj\n${body}\n`);
    if (stream) { text('stream\n'); bytes(stream); text('\nendstream\n'); }
    text('endobj\n');
  };
  text('%PDF-1.4\n');
  object(1, '<< /Type /Catalog /Pages 2 0 R >>');
  object(2, `<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((_, i) => `${3 + i * 3} 0 R`).join(' ')}] >>`);
  pages.forEach((p, i) => {
    const n = 3 + i * 3;
    const tall = Math.round((PAPER * p.height) / p.width);
    const draw = new TextEncoder().encode(`q ${PAPER} 0 0 ${tall} 0 0 cm /P Do Q`);
    object(n, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAPER} ${tall}] /Contents ${n + 1} 0 R /Resources << /XObject << /P ${n + 2} 0 R >> >> >>`);
    object(n + 1, `<< /Length ${draw.length} >>`, draw);
    object(n + 2, `<< /Type /XObject /Subtype /Image /Width ${p.width} /Height ${p.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${p.jpeg.length} >>`, p.jpeg);
  });
  const table = at;
  text(`xref\n0 ${starts.length}\n0000000000 65535 f \n${starts.slice(1).map((s) => `${String(s).padStart(10, '0')} 00000 n \n`).join('')}`);
  text(`trailer\n<< /Size ${starts.length} /Root 1 0 R >>\nstartxref\n${table}\n%%EOF\n`);
  return new Blob(parts as BlobPart[], { type: 'application/pdf' });
}

/** A kept page, as the picture a PDF holds: grey on white, nothing else carried over. */
export async function photoOfPage(page: Blob): Promise<PagePhoto> {
  const url = URL.createObjectURL(page);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    const g = canvas.getContext('2d');
    if (!g) throw new Error('no canvas');
    g.fillStyle = '#fff';
    g.fillRect(0, 0, canvas.width, canvas.height);
    g.drawImage(img, 0, 0);
    const jpeg = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/jpeg', 0.88));
    if (!jpeg) throw new Error('no picture');
    return { jpeg: new Uint8Array(await jpeg.arrayBuffer()), width: canvas.width, height: canvas.height };
  } catch {
    throw new Error('This phone could not put the page together.');
  } finally {
    URL.revokeObjectURL(url);
  }
}
