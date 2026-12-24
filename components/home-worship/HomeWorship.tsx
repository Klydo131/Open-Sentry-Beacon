'use client';

// Ten minutes at home (lib/home-worship.ts): sing, read, talk, pray. One phone in
// the middle of the table, so the words are large and one thing is on it at a time.
//
// IT TAKES THE WHOLE SCREEN, because the phone is passed round: a child holding it
// must not see that a message has come, or open somebody's files by accident.

import dynamic from 'next/dynamic';
import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronGlyph, ChevronLeftGlyph, PauseGlyph, PlayGlyph } from '@/components/Glyph';
import { Button, Card } from '@/components/ui';
import { useAwake } from '@/lib/awake';
import { BLESSING, HOME_READINGS, indexFor, kindOf, placeOf, readingOfHome, versesOf, type HomeReading, type Kind } from '@/lib/home-worship';
import { READER } from '@/lib/study/guided';
import { clockOf, useReading } from '@/lib/study/use-reading';

const Hymn = dynamic(() => import('@/components/home-worship/Hymn').then((m) => m.Hymn), {
  ssr: false, loading: () => <p className="min-h-[14rem] text-gray-600" role="status">Opening the hymn…</p>,
});

const STEPS = ['Sing', 'Read', 'Talk', 'Pray'] as const;
const FOR: Record<Kind, string> = { day: 'Today', friday: 'To welcome the Sabbath', sabbath: 'For the Sabbath' };
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Sabbath'];

/** The passage. Put away between steps and never unmounted, so the reader keeps the place. */
function Passage({ h, hidden }: { h: HomeReading; hidden: boolean }) {
  const reading = useMemo(() => readingOfHome(h), [h]);
  const { state, now, long, slow, kept, trouble, speaking, lit, play, pause, pace } = useReading(reading, hidden);
  if (hidden) return null;
  const playing = state === 'playing';
  return (
    <div data-together-passage>
      <p className="text-base text-gray-600">Take a verse each, or let one read. Or press Listen.</p>
      <div className="mt-4 flex flex-wrap items-center gap-3" role="group" aria-label={`${placeOf(h)}, read aloud`}>
        <button type="button" data-together-listen disabled={state === 'fetching'} onClick={() => { if (playing) pause(); else void play(); }}
          className="tap inline-flex items-center gap-2 rounded-xl bg-white px-5 text-lg font-semibold text-navy ring-1 ring-navy/20">
          {playing ? <PauseGlyph size={22} /> : <PlayGlyph size={22} />}
          {state === 'fetching' ? 'Getting it…' : playing ? 'Pause' : now > 0 ? 'Go on listening' : 'Listen'}
        </button>
        {(playing || now > 0) && (
          <button type="button" aria-pressed={slow} onClick={pace} className="tap-sm rounded-full bg-white px-4 text-sm font-semibold text-navy ring-1 ring-black/10">
            {slow ? 'Usual pace' : 'Slower'}
          </button>
        )}
        <span className="text-sm text-gray-600">{long ? `${clockOf(now)} of ${clockOf(long)}` : `Read by ${READER}${kept ? '' : '. Less than 1 MB'}`}</span>
      </div>
      {trouble && <p role="status" className="mt-3 text-base font-semibold text-navy">{trouble}</p>}
      <div lang="en" className="mt-4 space-y-1">
        {versesOf(h).map((words, i) => {
          const n = h.from + i;
          const on = speaking === n;
          return (
            <button key={n} type="button" ref={on ? lit : undefined} data-together-verse={n} aria-current={on ? 'true' : undefined}
              onClick={() => void play(reading.at[i])}
              className={`block w-full rounded-lg px-2 py-1.5 text-left text-xl leading-relaxed text-navy sm:text-2xl sm:leading-relaxed ${on ? 'bg-amber-100 underline decoration-2 underline-offset-4' : ''}`}>
              <span className="mr-2 text-sm font-bold text-gray-600">{n}</span>{words}
            </button>
          );
        })}
      </div>
      <p className="mt-4 text-sm text-gray-600">Tap a verse to hear it from there. King James Version.</p>
    </div>
  );
}

function Worship({ index, today, onLeave }: { index: number; today: number; onLeave: () => void }) {
  const h = HOME_READINGS[index];
  const [step, setStep] = useState(0);
  const head = useRef<HTMLHeadingElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const done = step === STEPS.length;
  useAwake(!done);
  // Named again at each step, and read from its top.
  useEffect(() => {
    sheet.current?.scrollTo({ top: 0 });
    head.current?.focus({ preventScroll: true });
  }, [step]);
  // The phone's own Back leaves it, and the page behind does not scroll.
  const leave = useRef(onLeave);
  leave.current = onLeave;
  useEffect(() => {
    window.history.pushState({ ...window.history.state, together: true }, '');
    const back = () => leave.current();
    window.addEventListener('popstate', back);
    const before = document.body.style.overflow;
    // The strips and badges that float over every page stand down (globals.css).
    document.documentElement.dataset.wholeScreen = '1';
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('popstate', back); document.body.style.overflow = before; delete document.documentElement.dataset.wholeScreen; };
  }, []);

  const next = HOME_READINGS[(today + 1) % HOME_READINGS.length];
  const titles = ['Sing together', h.title, 'Talk about it', 'Pray together', 'Say this to one another'];
  return createPortal(
    // Above the messages and the menus, and under a call that comes in (CallHost).
    <div role="dialog" aria-modal="true" aria-label="Ten minutes at home" className="solid-panel fixed inset-0 z-[55] flex flex-col bg-white text-navy" data-together={done ? 'done' : STEPS[step]}
      style={{ paddingTop: 'env(safe-area-inset-top, 0px)', paddingBottom: 'env(safe-area-inset-bottom, 0px)', paddingLeft: 'env(safe-area-inset-left, 0px)', paddingRight: 'env(safe-area-inset-right, 0px)' }}>
      <header className="mx-auto flex w-full max-w-3xl items-center gap-2 px-3 py-2 sm:px-6">
        <button type="button" onClick={() => window.history.back()} aria-label="Leave ten minutes at home" data-together-leave
          className="tap-sm inline-flex shrink-0 items-center gap-1 rounded-full pr-2 text-base font-semibold text-navy">
          <ChevronLeftGlyph size={20} /><span className="max-sm:sr-only">Leave</span>
        </button>
        {!done && (
          <ol className="grid flex-1 grid-cols-4 gap-1.5 sm:gap-2" aria-label="Steps">
            {STEPS.map((name, n) => (
              <li key={name}>
                <button type="button" aria-current={n === step ? 'step' : undefined} onClick={() => setStep(n)}
                  className={`tap-sm w-full rounded-full px-1 text-base font-semibold ${n === step ? 'bg-navy text-white' : 'bg-gray-100 text-navy'}`}>
                  {name}
                </button>
              </li>
            ))}
          </ol>
        )}
      </header>
      <div ref={sheet} className="min-h-0 flex-1 overflow-y-auto overscroll-contain" data-together-sheet>
        <div className="mx-auto max-w-3xl px-5 pb-8 pt-4 sm:px-8 sm:pt-8">
        <h1 ref={head} tabIndex={-1} className="text-2xl font-extrabold text-navy outline-none sm:text-3xl">{titles[step]}</h1>
        {step === 1 && <p className="mt-1 text-lg font-semibold text-gray-600">{placeOf(h)}</p>}
        <div className="mt-4">
          {step === 0 && <Hymn index={index} />}
          <Passage h={h} hidden={step !== 1} />
          {step === 2 && (
            <div data-together-talk>
              <p className="text-base text-gray-600">Listen to each other. There is no wrong answer, and anybody may pass.</p>
              <h2 className="mt-5 text-base font-bold text-gray-600">For everybody</h2>
              <p className="mt-1 text-xl font-semibold leading-relaxed text-navy sm:text-2xl sm:leading-relaxed">{h.ask}</p>
              <h2 className="mt-6 text-base font-bold text-gray-600">For the youngest</h2>
              <p className="mt-1 text-xl font-semibold leading-relaxed text-navy sm:text-2xl sm:leading-relaxed">{h.small}</p>
            </div>
          )}
          {step === 3 && (
            <div data-together-pray>
              <p className="text-base text-gray-600">Say it in your own words, one of you or all. A short prayer is a whole prayer. If nobody has the words tonight, read this one:</p>
              <p className="mt-5 text-xl leading-relaxed text-navy sm:text-2xl sm:leading-relaxed">{h.pray}</p>
            </div>
          )}
          {done && (
            <div data-together-done>
              <p lang="en" className="space-y-2 text-xl leading-relaxed text-navy sm:text-2xl sm:leading-relaxed">
                {BLESSING.map((line) => <span key={line} className="block">{line}</span>)}
              </p>
              <p className="mt-3 text-base text-gray-600">Numbers 6:24-26</p>
              <p className="mt-6 text-base text-gray-600">Tomorrow: {next.title}, {placeOf(next)}.</p>
            </div>
          )}
        </div>
        </div>
      </div>
      <footer className="border-t border-gray-200">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-5 py-2.5 sm:px-8">
          {step > 0 ? <Button variant="ghost" onClick={() => setStep(step - 1)}>Back</Button> : <span />}
          {done ? <Button variant="gold" onClick={() => window.history.back()}>Close</Button>
            : <Button variant="gold" onClick={() => setStep(step + 1)}>{step === STEPS.length - 1 ? 'Amen' : 'Next'}<ChevronGlyph size={18} /></Button>}
        </div>
      </footer>
    </div>,
    document.body,
  );
}

export function HomeWorship() {
  // The day is this device's, so it waits for the browser.
  const [today, setToday] = useState<number | null>(null);
  const [open, setOpen] = useState<number | null>(null);
  useEffect(() => {
    const look = () => { if (!document.hidden) setToday(indexFor(new Date())); };
    look();
    document.addEventListener('visibilitychange', look);
    return () => document.removeEventListener('visibilitychange', look);
  }, []);
  if (today === null) return <p role="status" className="p-6 text-gray-600">Opening…</p>;
  if (open !== null) return <Worship key={open} index={open} today={today} onLeave={() => setOpen(null)} />;
  const h = HOME_READINGS[today];
  return (
    <div className="mx-auto max-w-3xl space-y-4" data-together="">
      <div>
        <h1 className="text-2xl font-extrabold text-room sm:text-3xl">Ten minutes at home</h1>
        <p className="mt-1 text-lg text-room">Nothing to prepare. Put one phone where everybody can see it. It works for one person too.</p>
      </div>
      <Card className="p-5 sm:p-8">
        <p className="text-base font-bold text-gray-600">{FOR[kindOf(today)]}</p>
        <h2 className="mt-1 text-2xl font-extrabold text-navy sm:text-3xl">{h.title}</h2>
        <p className="mt-1 text-lg text-gray-600">{placeOf(h)}</p>
        <Button variant="gold" className="mt-5" onClick={() => setOpen(today)}>Begin<ChevronGlyph size={18} /></Button>
        <p className="mt-5 text-base text-gray-600">Every home has the same reading today. Nobody is told that you opened it, and nothing is counted.</p>
      </Card>
      <details className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-black/5" data-together-others>
        <summary className="tap-sm cursor-pointer text-lg font-bold text-navy">Choose another reading</summary>
        {[0, 1, 2, 3].map((week) => (
          <ul key={week} className="mt-3 grid gap-1 border-t border-gray-100 pt-3 sm:grid-cols-2" aria-label={`Week ${week + 1}`}>
            {HOME_READINGS.slice(week * 7, week * 7 + 7).map((x, d) => (
              <li key={x.id}>
                <button type="button" onClick={() => setOpen(week * 7 + d)} data-together-open={x.id}
                  className="tap w-full rounded-xl px-3 py-2 text-left hover:bg-gray-50">
                  <span className="block font-semibold text-navy">{x.title}</span>
                  <span className="block text-sm text-gray-600">{DAYS[d]} · {placeOf(x)}</span>
                </button>
              </li>
            ))}
          </ul>
        ))}
      </details>
    </div>
  );
}
