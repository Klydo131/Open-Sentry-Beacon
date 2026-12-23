// Words to say from memory, with more of them left out at each step.
//
// Apart from lib/study/bible.ts on purpose: Review uses it, and Review is part
// of the room, while what reads the Bible arrives only when the Bible is opened
// (tests/the-bible-beside-the-notes.mjs).

export const MEMORY_STEPS = ['Some hidden', 'First letters', 'All hidden'] as const;

/** A verse as words to say from memory. `show` is what is seen when it is hidden. */
export function hideWords(words: string, step: number): { word: string; hidden: boolean; show: string }[] {
  return words.replace(/\s+/g, ' ').trim().split(' ').map((word, i) => {
    const letters = word.replace(/[^\p{L}\p{N}]/gu, '');
    const hidden = letters.length > 0 && (step > 0 || i % 3 === 2);
    const blank = (from: number) => { let n = 0; return word.replace(/[\p{L}\p{N}]/gu, (ch) => (n++ < from ? ch : '_')); };
    return { word, hidden, show: hidden ? blank(step === 1 ? 1 : 0) : word };
  });
}
