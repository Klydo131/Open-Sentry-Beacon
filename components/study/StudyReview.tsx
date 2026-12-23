'use client';

// Review: the box of cards on the desk. What was put away comes back one card
// at a time: try to remember, look, and say how it went. That last tap is what
// decides when it comes back (lib/study/review.ts, which also says why there
// are no scores and no streaks here).

import { useEffect, useMemo, useRef, useState } from 'react';

import { CloseGlyph, PencilGlyph, PlusGlyph } from '@/components/Glyph';
import { StudyAsk } from '@/components/study/StudyAsk';
import { StudyMemory } from '@/components/study/StudyMemory';
import {
  CARDS_MAX, TODAY_MAX, afterReview, inDays, nextDay, readyOn, sayDay, waitAfter,
  type Remembered, type ReviewCard,
} from '@/lib/study/review';

/** The way in, on the shelf: how many are ready, or what this is for. */
export function StudyReviewStrip({ cards, onOpen }: { cards: ReviewCard[]; onOpen: () => void }) {
  const ready = Math.min(readyOn(cards).length, TODAY_MAX);
  const next = nextDay(cards);
  return (
    <button type="button" className="sr-review-strip" data-study-review-strip data-ready={ready} onClick={onOpen}>
      <span aria-hidden className="sr-review-mark"><span>{ready || cards.length || '?'}</span></span>
      <span className="min-w-0 flex-1">
        <span className="sr-start-title block">Review</span>
        <span className="sr-review-about">
          {ready ? `${ready} ready to remember today`
            : next ? `Nothing for today. The next is ready ${sayDay(next)}.`
              : 'Keep what you learn, before you forget'}
        </span>
      </span>
    </button>
  );
}

export function StudyReview({ cards, onSave, onForget, onAsk }: {
  cards: ReviewCard[];
  onSave: (card: ReviewCard) => void;
  onForget: (id: string) => void;
  onAsk: (question: string, answer: string) => string;
}) {
  // THE PILE IS TAKEN ONCE, when the room is opened: a card that has been
  // answered leaves it, and one that arrives from another device waits.
  const [pile, setPile] = useState<string[]>(() => readyOn(cards).slice(0, TODAY_MAX).map((c) => c.id));
  const [size, setSize] = useState(pile.length);
  const [looked, setLooked] = useState(false);
  const [last, setLast] = useState<ReviewCard | null>(null);
  const [form, setForm] = useState('');
  const [said, setSaid] = useState<{ words: string; undo?: () => void } | null>(null);
  const head = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);

  const byId = useMemo(() => new Map(cards.map((c) => [c.id, c])), [cards]);
  const left = pile.filter((id) => byId.has(id));
  const card = left.length ? byId.get(left[0])! : null;
  const waiting = readyOn(cards).length;
  const kept = useMemo(() => [...cards].sort((a, b) => a.due.localeCompare(b.due) || a.made - b.made), [cards]);

  // The next card is read out, and a keyboard is on it.
  useEffect(() => {
    if (moved.current) head.current?.focus({ preventScroll: true });
    moved.current = false;
  }, [card?.id, looked]);

  const answer = (how: Remembered) => {
    if (!card) return;
    moved.current = true;
    onSave(afterReview(card, how));
    setLast(card);
    setSaid(null);
    setLooked(false);
    setPile(left.slice(1));
  };

  const undo = () => {
    if (!last) return;
    moved.current = true;
    onSave(last);
    setPile([last.id, ...left]);
    setLast(null);
    setLooked(false);
  };

  const more = () => {
    const next = readyOn(cards).slice(0, TODAY_MAX).map((c) => c.id);
    moved.current = true;
    setPile(next);
    setSize(next.length);
    setLast(null);
  };

  const forget = (c: ReviewCard) => {
    onForget(c.id);
    setSaid({ words: `“${short(c.front)}” is out of the box.`, undo: () => { onSave(c); setSaid(null); } });
  };

  return (
    <div className="sr-review" data-study-review>
      <h1 className="sr-title">Review</h1>
      <p className="sr-subtitle mt-1">Try to remember first, then look. That is the part that makes it stay.</p>

      {card ? (
        <section aria-label="The card to remember" className="sr-card" data-review-card={card.kind} data-more={left.length > 2 ? 2 : left.length - 1}>
          <p className="sr-card-count">{size - left.length + 1} of {size}</p>
          <h2 ref={head} tabIndex={-1} className="sr-card-front">{card.front}</h2>
          {!looked ? (
            <>
              <p className="sr-bible-above">{card.kind === 'verse' ? 'Say it out loud, or in your heart.' : 'Answer it in your own words.'}</p>
              {card.kind === 'verse' && <StudyMemory key={card.id} words={card.back} start={card.step === 0 ? 0 : card.step < 3 ? 1 : 2} />}
              <button type="button" className="sr-bible-button sr-bible-button--main sr-card-look" onClick={() => { moved.current = true; setLooked(true); }}>
                {card.kind === 'verse' ? 'Check it' : 'Show the answer'}
              </button>
            </>
          ) : (
            <>
              <p className="sr-card-back" data-review-answer>{card.back}</p>
              <p className="sr-card-ask" id="sr-card-ask">Did you remember it?</p>
              <div role="group" aria-labelledby="sr-card-ask" className="sr-card-ways">
                {(card.step === 0 ? (['not-yet', 'yes'] as const) : (['not-yet', 'almost', 'yes'] as const)).map((how) => (
                  <button key={how} type="button" className="sr-card-way" data-how={how} onClick={() => answer(how)}>
                    <span className="sr-card-way-word">{how === 'yes' ? 'Yes' : how === 'almost' ? 'Almost' : 'Not yet'}</span>
                    <span className="sr-card-way-when">{inDays(waitAfter(card, how))}</span>
                  </button>
                ))}
              </div>
            </>
          )}
        </section>
      ) : (
        <section className="sr-card sr-card--quiet" data-review-done>
          <h2 ref={head} tabIndex={-1} className="sr-card-front">
            {size ? 'That is enough for now.' : cards.length ? 'Nothing to review today.' : 'Your box is empty.'}
          </h2>
          <p className="sr-bible-above">
            {waiting ? 'A few more are ready, if you have the time. They can also wait.'
              : cards.length ? `The next is ready ${sayDay(nextDay(cards))}.`
                : 'On a page, open the Bible, tap a verse and choose Review later. Or write a question of your own here.'}
          </p>
          {waiting > 0 && <button type="button" className="sr-bible-button tap-sm mt-4" onClick={more}>Do a few more</button>}
        </section>
      )}

      <p className="sr-review-say" role="status">
        {last && !said && <button type="button" className="sr-bible-link tap-sm" onClick={undo}>Go back to the last card</button>}
        {said && <span className="min-w-0 flex-1">{said.words}</span>}
        {said?.undo && <button type="button" className="sr-bible-link tap-sm" onClick={said.undo}>Undo</button>}
      </p>

      {form === 'new' ? (
        <StudyAsk
          onCancel={() => setForm('')}
          onSave={(q, a) => { setSaid({ words: onAsk(q, a) }); setForm(''); }}
        />
      ) : cards.length < CARDS_MAX && (
        <button type="button" className="sr-bible-button tap-sm" onClick={() => setForm('new')} data-review-add><PlusGlyph size={17} className="mr-1.5" />Add a question</button>
      )}

      {kept.length > 0 && (
        <section aria-labelledby="sr-kept" className="mt-8">
          <h2 id="sr-kept" className="sr-start-head">In your box · {kept.length}</h2>
          <ul className="sr-group sr-kept">
            {kept.map((c) => (
              <li key={c.id}>
                {form === c.id ? (
                  <StudyAsk
                    question={c.front}
                    answer={c.back}
                    saveLabel="Save"
                    onCancel={() => setForm('')}
                    onSave={(q, a) => { onSave({ ...c, front: q.trim(), back: a.trim() }); setForm(''); }}
                  />
                ) : (
                  <div className="flex items-center gap-1">
                    <span className="min-w-0 flex-1 py-3">
                      <span className="sr-kept-front">{c.front}</span>
                      <span className="sr-review-about">Ready {sayDay(c.due)}</span>
                    </span>
                    {c.kind === 'question' && (
                      <button type="button" className="sr-icon-btn tap-sm shrink-0" onClick={() => setForm(c.id)} aria-label={`Change “${short(c.front)}”`}><PencilGlyph size={18} /></button>
                    )}
                    <button type="button" className="sr-icon-btn tap-sm shrink-0" onClick={() => forget(c)} aria-label={`Take “${short(c.front)}” out of the box`}><CloseGlyph size={18} /></button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

const short = (s: string) => (s.length > 40 ? `${s.slice(0, 40).trimEnd()}…` : s);
