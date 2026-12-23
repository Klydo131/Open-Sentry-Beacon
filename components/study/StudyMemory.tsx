'use client';

// Words to say from memory, with more of them hidden at each step. A gap shows
// its word when tapped. Used beside the Bible (StudyBible.tsx) and on a verse's
// card in Review (StudyReview.tsx).

import { Fragment, useMemo, useState } from 'react';

import { MEMORY_STEPS, hideWords } from '@/lib/study/from-memory';

export function StudyMemory({ words, start = 0 }: { words: string; start?: number }) {
  const [step, setStep] = useState(start);
  const [seen, setSeen] = useState<ReadonlySet<number>>(new Set());
  const list = useMemo(() => hideWords(words, step), [words, step]);
  const gaps = list.flatMap((w, i) => (w.hidden ? [i] : []));
  const allSeen = gaps.every((i) => seen.has(i));
  const peek = (i: number) => setSeen((was) => {
    const next = new Set(was);
    if (!next.delete(i)) next.add(i);
    return next;
  });
  return (
    <>
      <div role="group" aria-label="How much is hidden" className="sr-seg sr-bible-steps">
        {MEMORY_STEPS.map((label, i) => (
          <button key={label} type="button" className="tap-sm" aria-pressed={step === i} onClick={() => { setStep(i); setSeen(new Set()); }}>{label}</button>
        ))}
      </div>
      <p className="sr-bible-text sr-bible-text--memory">
        {list.map((w, i) => (
          <Fragment key={i}>
            {w.hidden ? (
              <span
                role="button"
                tabIndex={0}
                aria-pressed={seen.has(i)}
                aria-label={seen.has(i) ? w.word : step === 1 ? `Hidden word, begins with ${w.show.replace(/[^\p{L}\p{N}]/gu, '').charAt(0)}` : 'Hidden word'}
                className="sr-gap"
                onClick={() => peek(i)}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); peek(i); } }}
              >
                {seen.has(i) ? w.word : w.show}
              </span>
            ) : w.word}
            {' '}
          </Fragment>
        ))}
      </p>
      <button type="button" className="sr-bible-button tap-sm mt-4" onClick={() => setSeen(allSeen ? new Set() : new Set(gaps))}>
        {allSeen ? 'Hide the words again' : 'Show every word'}
      </button>
    </>
  );
}
