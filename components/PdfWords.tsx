'use client';

// One page of a PDF as words: large, in one column, in the look the person has
// chosen, so nobody has to push a picture of small print about.
//
// A paragraph can be tapped. In the Study Room that is where studying starts:
// say what it means, or be asked about it later (docs/STUDY-RESEARCH.md: putting
// a thing in your own words is among the best supported ways to learn it, and
// marking it alone is among the worst).

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { copyText } from '@/lib/share';
import { paragraphsOf, piecesOf, plain, type Paragraph, type WordsDoc } from '@/lib/pdf-words';

/** What the room that opened the PDF can do with a passage. */
export interface PassageTool {
  id: string;
  label: string;
  /** Its form. `done` closes it, and says what happened. */
  form: (passage: string, page: number, done: (said?: string) => void) => ReactNode;
}

export const WORD_SIZES = [17, 19, 21, 24, 28, 32, 38] as const;

function Marked({ words, look }: { words: string; look: string }) {
  const want = plain(look.replace(/\s+/g, ' ').trim());
  if (want.length < 2) return <>{words}</>;
  const low = plain(words);
  const out: ReactNode[] = [];
  let from = 0;
  for (let at = low.indexOf(want); at >= 0; at = low.indexOf(want, from)) {
    out.push(words.slice(from, at), <mark key={at} className="pdf-found">{words.slice(at, at + want.length)}</mark>);
    from = at + want.length;
  }
  return <>{out}{words.slice(from)}</>;
}

export function PdfWords({ doc, page, size, look = '', tools = [], onSay, onUnkept }: {
  doc: WordsDoc;
  page: number;
  size: number;
  look?: string;
  tools?: PassageTool[];
  onSay: (words: string) => void;
  /** Something has been typed that is not kept yet, or no longer. */
  onUnkept?: (is: boolean) => void;
}) {
  const [text, setText] = useState<Paragraph[] | null>(null);
  const [chosen, setChosen] = useState<number | null>(null);
  // The form stays with its paragraph while the pages are turned: somebody may
  // want to read on before they answer.
  const [using, setUsing] = useState<{ tool: PassageTool; passage: string; page: number } | null>(null);
  const putAway = () => { setUsing(null); onUnkept?.(false); };
  const top = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let live = true;
    setText(null);
    setChosen(null);
    void doc.getPage(page).then(async (p) => {
      const found = paragraphsOf(await piecesOf(p));
      if (live) setText(found);
    }).catch(() => { if (live) setText([]); });
    top.current?.closest('.overflow-auto')?.scrollTo(0, 0);
    return () => { live = false; };
  }, [doc, page]);

  const passage = using?.passage ?? (chosen === null ? '' : text?.[chosen]?.words ?? '');
  return (
    <div className="pdf-words-desk">
      <div ref={top} className="pdf-words" style={{ fontSize: size }} data-pdf-words={page}>
        {text === null ? null : text.length === 0 ? (
          <p className="pdf-words-none">This page is a photograph, so its words cannot be made larger here. Tap Picture to see it.</p>
        ) : text.map((p, i) => (
          <button
            key={i}
            type="button"
            className="pdf-para"
            data-heading={p.heading || undefined}
            aria-pressed={chosen === i}
            onClick={() => { if (!using) setChosen(chosen === i ? null : i); }}
          >
            <Marked words={p.words} look={look} />
          </button>
        ))}
      </div>
      {passage && (
        <div className="pdf-passage" data-pdf-passage>
          {using ? (
            <div
              onInput={() => onUnkept?.(true)}
              // Escape leaves the box, and the words stay in it.
              onKeyDown={(e) => { if (e.key === 'Escape') { e.preventDefault(); (e.target as HTMLElement).blur(); } }}
            >
              <blockquote className="pdf-passage-words">{passage}{using.page !== page && <span className="mt-1 block text-sm">Page {using.page}</span>}</blockquote>
              {using.tool.form(using.passage, using.page, (said) => { putAway(); if (said) { setChosen(null); onSay(said); } })}
            </div>
          ) : (
            <div className="flex flex-wrap gap-2">
              {tools.map((t, i) => (
                <button key={t.id} type="button" className="pdf-tool tap" data-main={i === 0 || undefined} onClick={() => setUsing({ tool: t, passage, page })}>{t.label}</button>
              ))}
              <button
                type="button"
                className="pdf-tool tap"
                onClick={async () => { onSay(await copyText(passage) ? 'Copied.' : 'This device did not let the app copy.'); setChosen(null); }}
              >
                Copy
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
