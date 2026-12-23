// What somebody writes about a book they are reading, put on a page of their own
// in their Study Room: one page for each book, made the first time there is
// something to keep, and never before.

import { Text, type Store } from '@blocksuite/store';

/** The page a book's notes are on. Its name is the way back to it, on any device. */
export const notesTitle = (book: string) => `Notes: ${book.replace(/\.pdf$/i, '').replace(/\s+/g, ' ').trim().slice(0, 120) || 'my book'}`;

/** The passage as a quote with where it is from, then what they said about it. */
export function writeNote(store: Store, passage: string, where: string, words: string): void {
  store.transact(() => {
    const rootId = store.root?.id ?? store.addBlock('affine:page', {});
    if (store.getBlocksByFlavour('affine:surface').length === 0) store.addBlock('affine:surface', {}, rootId);
    const note = store.getBlocksByFlavour('affine:note')[0]?.model;
    const noteId = note?.id ?? store.addBlock('affine:note', {}, rootId);
    // An empty last line is where the writing would have gone. One with lines
    // tucked under it stays: taking it off would take them too.
    const last = note?.children.at(-1) as { flavour?: string; text?: { length: number }; children?: unknown[] } | undefined;
    if (note && last?.flavour === 'affine:paragraph' && !last.text?.length && !last.children?.length) store.deleteBlock(note.children.at(-1)!);
    store.addBlock('affine:paragraph', { type: 'quote', text: new Text(`${passage}\n${where}`) }, noteId);
    store.addBlock('affine:paragraph', { type: 'text', text: new Text(words) }, noteId);
  });
}
