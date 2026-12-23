// The "Try these" shelf in Pieces: real music in the public domain, from one
// page of a hymn to eleven pages of Handel, and two scans of old paper. They
// are files in public/music/, with their sources in CREDITS.txt there, opened
// by exactly the code that opens anybody's own file. Fetched when tapped, and
// not kept for use without signal until then: somebody on prepaid data does
// not pay for music they never opened (scripts/offline-files.mjs).

export interface ShelfPiece { file: string; title: string; what: string; scan?: true }

export const SHELF: ShelfPiece[] = [
  { file: 'amazing-grace', title: 'Amazing Grace', what: 'Hymn, 1 page' },
  { file: 'holy-holy-holy', title: 'Holy, Holy, Holy', what: 'Hymn, 1 page' },
  { file: 'abide-with-me', title: 'Abide With Me', what: 'Hymn, 1 page' },
  { file: 'hallelujah-chorus', title: 'Hallelujah Chorus', what: 'Handel, 4 voices, 11 pages' },
  { file: 'hosanna', title: 'Hosanna to the Living Lord', what: 'Scan of a 1920 hymnal page', scan: true },
  { file: 'beethoven-hallelujah', title: 'Hallelujah, The Mount of Olives', what: 'Beethoven, scan of a 1900 print, 4 pages', scan: true },
];

/** The PDF itself. */
export async function shelfFile(piece: ShelfPiece): Promise<File> {
  const answer = await fetch(`/music/${piece.file}.pdf`).catch(() => null);
  if (!answer?.ok) throw new Error('This piece needs a connection the first time. Try again when you have signal.');
  return new File([await answer.blob()], `${piece.title}.pdf`, { type: 'application/pdf' });
}
