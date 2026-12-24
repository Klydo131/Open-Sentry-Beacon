// A guided study's page: the four answers, each under its own heading, in the
// room's ordinary blocks. The heading is how an answer is found again, so a
// person may write more on the page, move things, or change an answer there.

import { Text, type BlockModel, type Store } from '@blocksuite/store';
import { ANSWER_KEYS, NO_ANSWERS, headings, placeOf, type Answers, type Meeting } from '@/lib/study/guided';
import type { Role } from '@/lib/types';

const wordsOf = (b?: BlockModel | null) => String((b as { text?: unknown } | null | undefined)?.text ?? '');
const isHeading = (b: BlockModel) => /^h[1-6]$/.test(String((b.props as { type?: unknown }).type ?? ''));

/** The heading's block and the line under it, wherever they have been moved to. */
function under(store: Store, heading: string): { head: BlockModel; line: BlockModel | null } | null {
  const head = store.getBlocksByFlavour('affine:paragraph').map((b) => b.model).find((b) => isHeading(b) && wordsOf(b).trim() === heading);
  if (!head) return null;
  const next = store.getNext(head);
  return { head, line: next?.flavour === 'affine:paragraph' && !isHeading(next) ? next : null };
}

export function answersOn(store: Store, role: Role): Answers {
  const titles = headings(role);
  const out = { ...NO_ANSWERS };
  for (const key of ANSWER_KEYS) out[key] = wordsOf(under(store, titles[key])?.line);
  return out;
}

export function writeAnswers(store: Store, meeting: Meeting, answers: Answers, role: Role): void {
  const titles = headings(role);
  store.withoutTransact(() => {
    const fresh = !store.root;
    const rootId = store.root?.id ?? store.addBlock('affine:page', {});
    if (store.getBlocksByFlavour('affine:surface').length === 0) store.addBlock('affine:surface', {}, rootId);
    const noteId = store.getBlocksByFlavour('affine:note')[0]?.id ?? store.addBlock('affine:note', {}, rootId);
    if (fresh) store.addBlock('affine:paragraph', { type: 'quote', text: new Text(`${meeting.who}: ${placeOf(meeting)}`) }, noteId);
    for (const key of ANSWER_KEYS) {
      const words = answers[key].trim();
      const had = under(store, titles[key]);
      if (!had) {
        // A heading taken off the page stays off until there is something to put under it.
        if (!fresh && !words) continue;
        store.addBlock('affine:paragraph', { type: 'h2', text: new Text(titles[key]) }, noteId);
        store.addBlock('affine:paragraph', { type: 'text', text: new Text(words) }, noteId);
      } else if (had.line) {
        const text = (had.line as { text?: Text }).text;
        if (text && String(text) !== words) { text.clear(); if (words) text.insert(words, 0); }
      } else if (words) {
        const parent = store.getParent(had.head);
        if (parent) store.addBlock('affine:paragraph', { type: 'text', text: new Text(words) }, parent, parent.children.indexOf(had.head) + 1);
      }
    }
  });
}
