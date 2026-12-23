// Cover my notes: the headings stay, the writing under them is covered, and
// somebody says each part before looking.
//
// The oldest way to study from an exercise book, a hand over the page, and one
// of the few that testing has borne out (docs/STUDY-RESEARCH.md). It works on
// any page, needs nothing prepared, and changes nothing that was written: a
// covered line is an attribute on what is drawn, never on the page itself.

const LINES = 'rich-text, affine-image, affine-latex, affine-attachment, affine-bookmark';
const HEADING = '.h1, .h2, .h3, .h4, .h5, .h6';
const isHeading = (el: Element) => Boolean(el.closest('.affine-paragraph-rich-text-wrapper')?.matches(HEADING));
const hasWords = (el: Element) => el.tagName !== 'RICH-TEXT' || Boolean(el.textContent?.replace(/\u200B/g, '').trim());

const lines = (host: Element) => [...host.querySelectorAll<HTMLElement>(LINES)];

/** Cover everything but the headings. Gives back how many lines were covered. */
export function coverAll(host: Element): number {
  let n = 0;
  for (const el of lines(host)) {
    if (isHeading(el) || !hasWords(el)) continue;
    el.dataset.cover = 'on';
    n += 1;
  }
  return n;
}

export function uncoverAll(host: Element) {
  for (const el of host.querySelectorAll<HTMLElement>('[data-cover]')) delete el.dataset.cover;
}

export const covered = (host: Element): HTMLElement[] => [...host.querySelectorAll<HTMLElement>('[data-cover="on"]')];

/** A tap: a covered line shows, a shown one is covered again, and a heading shows its whole part. */
export function tapCover(host: Element, target: Element) {
  const line = target.closest<HTMLElement>('[data-cover]');
  if (line) { line.dataset.cover = line.dataset.cover === 'on' ? 'seen' : 'on'; return; }
  const all = lines(host);
  const from = all.findIndex((el) => isHeading(el) && el.closest('affine-paragraph')?.contains(target));
  if (from < 0) return;
  for (const el of all.slice(from + 1)) {
    if (isHeading(el)) break;
    if (el.dataset.cover) el.dataset.cover = 'seen';
  }
}
