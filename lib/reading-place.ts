// Where somebody is in each PDF they read, and the pages they marked. Kept on
// this device only, and gone when they sign out (lib/live/kept.ts): what a
// person is reading is theirs.

const PREFIX = 'beacon.reading.';
/** Where a book reader (components/EpubReader.tsx) keeps the same thing. */
const EPUB = 'hb-epub:';
/** Also a person's own, and so also gone: unsent messages (lib/drafts.ts) and "Already in touch" (lib/in-touch.ts). */
const THEIRS = ['hb-draft:', 'hb-touch:'];

/** Whose places these are: the account's own id, which the sign-in already keeps here. */
const WHO = 'beacon.reading-who';

export interface Place { page: number; marks: number[] }

const keyOf = (id: string) => PREFIX + id.replace(/[^A-Za-z0-9_-]/g, '').slice(0, 64);

export function readPlace(id: string, pages: number): Place {
  const none = { page: 1, marks: [] };
  try {
    const raw = JSON.parse(localStorage.getItem(keyOf(id)) ?? 'null') as Partial<Place> | null;
    const real = (n: unknown): n is number => Number.isInteger(n) && (n as number) >= 1 && (n as number) <= pages;
    return raw ? { page: real(raw.page) ? raw.page : 1, marks: Array.isArray(raw.marks) ? [...new Set(raw.marks.filter(real))].sort((a, b) => a - b) : [] } : none;
  } catch { return none; }
}

export function keepPlace(id: string, place: Place) {
  try { localStorage.setItem(keyOf(id), JSON.stringify({ page: place.page, marks: place.marks.slice(0, 200) })); } catch { /* refused: it opens at the start */ }
}

/** Somebody is signed in on this device. If the last reader was somebody else, theirs goes first. */
export function readingAs(who: string) {
  try {
    const before = localStorage.getItem(WHO);
    if (before === who) return;
    if (before) forgetEveryPlace();
    localStorage.setItem(WHO, who);
  } catch { /* refused: nothing is kept either */ }
}

/** Signing out, or somebody else using this device. */
export function forgetEveryPlace() {
  try {
    localStorage.removeItem(WHO);
    for (const k of Object.keys(localStorage)) if ([PREFIX, EPUB, ...THEIRS].some((p) => k.startsWith(p))) localStorage.removeItem(k);
  } catch { /* refused: nothing was kept */ }
}
