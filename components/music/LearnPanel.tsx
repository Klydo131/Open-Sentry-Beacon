'use client';

// The Learn folder: a shelf of music books. Five teach, one thing to a lesson,
// the sixth is the hymnal, and a ribbon marks where you have got to. Opening a
// book shows its contents page. Below the shelf are two games. Asked for on
// 22 December 2026: fun and educational, and like music as it has always been
// learnt, from a book on a stand.
//
// Everything is in the app itself, so it works with no signal, and how it has
// gone stays on this phone (lib/music/practice-store.ts). Nothing is locked: a
// person who already reads music goes straight to the hymns.

import { useMemo, useState } from 'react';
import { Button, Card } from '@/components/ui';
import { EchoTheTune, ReadTheNote } from '@/components/music/Games';
import { Practice, Stars } from '@/components/music/Practice';
import { HYMNS } from '@/lib/music/hymns';
import { BOOKS, starsFor, type Lesson } from '@/lib/music/lessons';
import type { PracticeRecord } from '@/lib/music/practice';
import { recordOf, records } from '@/lib/music/practice-store';
import { scoreFromText } from '@/lib/music/score-file';
import { dayNumber, todaysMix, type MixPart } from '@/lib/music/today';
import { musicXmlOf, type Tune } from '@/lib/music/tunes';

// The six books, in cloth of their own colour with a stamped emblem.
const COVER: { [book: string]: { cloth: string; emblem: string } } = {
  first: { cloth: 'var(--mint)', emblem: 'M22 36V8M22 36a7 5 0 1 1-14 0 7 5 0 0 1 14 0zM22 8c2 8 12 8 12 18' },
  rhythm: { cloth: 'var(--peach)', emblem: 'M18 6h12l9 36H9zM13 30h22M24 30 34 10' },
  hands: { cloth: 'var(--sky)', emblem: 'M14 6c-8 6 0 12-6 18 6 6-2 12 6 18M18 10h22M18 16h22M18 32h22M18 38h22' },
  scales: { cloth: 'var(--lilac)', emblem: 'M5 40h8v-8h8v-8h8v-8h8V8h6' },
  chords: { cloth: 'var(--lemon)', emblem: 'M34 40V8M34 38a7 5 0 1 1-14 0 7 5 0 0 1 14 0zM34 27a7 5 0 1 1-14 0 7 5 0 0 1 14 0zM34 16a7 5 0 1 1-14 0 7 5 0 0 1 14 0z' },
  hymns: { cloth: 'var(--coral)', emblem: 'M24 12v28M24 12C19 7 11 7 5 9v28c6-2 14-2 19 3 5-5 13-5 19-3V9c-6-2-14-2-19 3z' },
};
const SHELF: { id: string; title: string; about: string; tunes: Tune[]; cloth: string; emblem: string }[] = [
  ...BOOKS.map((b) => ({ id: b.id, title: b.title, about: b.about, tunes: b.lessons as Tune[], ...COVER[b.id] })),
  { id: 'hymns', title: 'Hymns', about: 'Begin with the tune alone. Play it well and the choir joins you.', tunes: HYMNS, ...COVER.hymns },
];
const LESSONS: Lesson[] = BOOKS.flatMap((b) => b.lessons);
/** Everything there is to play, in the order it is taught: lessons, then hymns. */
const TUNES: Tune[] = SHELF.flatMap((b) => b.tunes);
const GAMES = {
  read: { title: 'Read the note', kept: ['game-read-five', 'game-read-treble', 'game-read-bass'] },
  echo: { title: 'Echo the tune', kept: ['game-echo', 'game-echo-ear'] },
};
const WHY: { [kind in MixPart['kind']]: string } = { game: 'Warm up', again: 'Again', new: 'New' };

function timesOf(id: string, all: { [piece: string]: PracticeRecord }): number {
  const r = recordOf(id, all);
  return (r.play?.times ?? 0) + (r.learn?.times ?? 0);
}
/** How often a part of the mix has been played to its end. */
const playedOf = (part: MixPart, all: { [piece: string]: PracticeRecord }) =>
  part.kind === 'game' ? GAMES[part.id as 'read' | 'echo'].kept.reduce((n, id) => n + timesOf(id, all), 0) : timesOf(part.id, all);
const titleOf = (part: MixPart) => (part.kind === 'game' ? GAMES[part.id as 'read' | 'echo'].title : TUNES.find((t) => t.id === part.id)!.title);

function starsOf(id: string, all: { [piece: string]: PracticeRecord }): number {
  const r = recordOf(id, all);
  return Math.max(starsFor(r.play?.best ?? 0), Math.min(2, starsFor(r.learn?.best ?? 0)));
}

/** A tune as the practice screen wants it: its score, its lines named, its sheet. */
function opened(tune: Tune) {
  const text = musicXmlOf(tune);
  const score = scoreFromText(text, tune.title);
  const lines = score.lines.length === tune.names.length ? score.lines.map((l, i) => ({ ...l, name: tune.names[i] })) : score.lines;
  return { tune, score: { ...score, lines }, sheet: { kind: 'xml' as const, text } };
}

export function LearnPanel() {
  const [all, setAll] = useState(records);
  const [open, setOpen] = useState<ReturnType<typeof opened> | null>(null);
  const [game, setGame] = useState<'read' | 'echo' | null>(null);
  const [error, setError] = useState('');
  const refresh = () => setAll(records());

  // TODAY'S MIX (lib/music/today.ts): chosen when it is started, and kept until
  // the room is left. A part is done when it has been played to its end.
  const [mix, setMix] = useState<{ part: MixPart; before: number }[] | null>(null);
  const done = mix?.map((m) => playedOf(m.part, all) > m.before) ?? [];
  const upNext = mix ? mix[done.indexOf(false)]?.part ?? null : null;

  const nextLesson = useMemo(() => LESSONS.find((l) => starsOf(l.id, all) === 0) ?? null, [all]);
  const [book, setBook] = useState(() => BOOKS.find((b) => b.lessons.some((l) => starsOf(l.id, all) === 0))?.id ?? 'hymns');
  const earned = LESSONS.reduce((n, l) => n + starsOf(l.id, all), 0);

  const shown = SHELF.find((b) => b.id === book) ?? SHELF[0];

  const start = (tune: Tune) => {
    setError('');
    try { setOpen(opened(tune)); } catch { setError('This piece could not be opened.'); }
  };
  const play = (part: MixPart) => {
    if (part.kind === 'game') setGame(part.id as 'read' | 'echo');
    else start(TUNES.find((t) => t.id === part.id)!);
  };
  const startMix = () => {
    const now = records();
    const parts = todaysMix(dayNumber(new Date()), TUNES.map((t) => ({ id: t.id, stars: starsOf(t.id, now), times: timesOf(t.id, now) })));
    setMix(parts.map((part) => ({ part, before: playedOf(part, now) })));
    if (parts[0]) play(parts[0]);
  };
  const after = open ? LESSONS[LESSONS.findIndex((l) => l.id === open.tune.id) + 1] : undefined;
  const isLesson = !!open && LESSONS.some((l) => l.id === open.tune.id);

  return (
    <div className="space-y-5" data-music-learn>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <div className="min-w-0 flex-1 basis-64">
          <h2 className="text-xl font-bold text-navy">{earned === 0 ? 'Learn to play, a minute at a time' : nextLesson ? 'Welcome back' : 'Every lesson done'}</h2>
          <p className="mt-0.5 text-sm text-gray-600" data-learn-earned={earned}>
            {nextLesson
              ? <>Next: <strong>{nextLesson.title}</strong>. {earned === 0 ? 'The piano is on the screen, so you need no other.' : `You have ${earned} of ${LESSONS.length * 3} stars.`}</>
              : `${earned} of ${LESSONS.length * 3} stars. Now make a hymn your own.`}
          </p>
        </div>
        {earned === 0 && nextLesson && <Button variant="gold" onClick={() => start(nextLesson)}>▶ Start the first lesson</Button>}
        {earned > 0 && !mix && <Button variant="gold" onClick={startMix}>▶ Today&rsquo;s mix</Button>}
        {earned > 0 && nextLesson && <Button variant="ghost" onClick={() => start(nextLesson)}>Next lesson</Button>}
      </div>
      {mix && (
        <section className="stage mix" aria-label="Today's mix" data-mix>
          <ol className="mix-parts">
            {mix.map(({ part }, i) => (
              <li key={part.id} data-done={done[i] ? '' : undefined} aria-current={part === upNext ? 'step' : undefined}>
                <span className="mix-dot" aria-hidden>{done[i] ? '✓' : i + 1}</span>
                <span className="min-w-0"><span className="block text-xs font-bold text-white/75">{WHY[part.kind]}{done[i] && <span className="sr-only">, done</span>}</span><strong className="block leading-tight">{titleOf(part)}</strong></span>
              </li>
            ))}
          </ol>
          {upNext
            ? <button type="button" className="music-go mix-go" onClick={() => play(upNext)}>▶ Go on</button>
            : <p role="status" className="mix-end">🎉 That is today&rsquo;s mix.</p>}
        </section>
      )}
      {error && <p role="alert" className="text-sm font-semibold text-red-700">{error}</p>}

      <div className="music-shelf">
        <ul className="grid grid-cols-3 items-end gap-x-3 gap-y-4 sm:grid-cols-6 sm:gap-x-4">
          {SHELF.map((b) => (
            <li key={b.id}>
              <button type="button" className="music-book" style={{ ['--cloth' as string]: b.cloth }} aria-expanded={book === b.id} aria-controls="music-contents" onClick={() => setBook(b.id)} data-book-id={b.id}>
                {nextLesson && b.tunes.some((t) => t.id === nextLesson.id) && <span className="music-ribbon" aria-hidden>Next</span>}
                <strong>{b.title}</strong>
                <svg viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={b.emblem} /></svg>
                <span className="w-full text-xs font-bold tabular-nums">{b.tunes.filter((t) => starsOf(t.id, all) > 0).length} of {b.tunes.length}<span className="music-book-bar mx-auto" aria-hidden><i style={{ width: `${(100 * b.tunes.filter((t) => starsOf(t.id, all) > 0).length) / b.tunes.length}%` }} /></span></span>
              </button>
            </li>
          ))}
        </ul>
      </div>

      <section id="music-contents" className="music-contents px-4 py-4 sm:px-7" aria-label={`${shown.title}: contents`}>
        <h3 className="text-center text-2xl font-extrabold">{shown.title}</h3>
        <p className="mb-2 text-center text-sm">{shown.about}</p>
        <ol className="min-[900px]:columns-2 min-[900px]:gap-14">
          {shown.tunes.map((t, i) => <TuneRow key={t.id} n={i + 1} tune={t} about={(t as Partial<Lesson>).teaches ?? t.by} stars={starsOf(t.id, all)} marked={t.id === nextLesson?.id} onOpen={() => start(t)} />)}
        </ol>
        {shown.id === 'hymns' && <p className="mt-3 text-center text-xs">Words, tunes and settings in the public domain, from the Open Hymnal Project.</p>}
      </section>

      <div className="grid gap-4 sm:grid-cols-2" data-music-games>
        <Card className="flex flex-col p-5">
          <h2 className="text-lg font-bold text-navy">Note cards: read the note</h2>
          <p className="mb-3 mt-1 flex-1 text-sm text-gray-600">Turn a card. Which key is it? Ten cards, no clock.</p>
          <div className="flex items-center justify-between gap-3">
            <Button variant="ghost" onClick={() => setGame('read')}>Play</Button>
            <Stars n={Math.max(...['five', 'treble', 'bass'].map((k) => starsOf(`game-read-${k}`, all)))} label="Read the note" />
          </div>
        </Card>
        <Card className="flex flex-col p-5">
          <h2 className="text-lg font-bold text-navy">Echo the tune</h2>
          <p className="mb-3 mt-1 flex-1 text-sm text-gray-600">Your teacher plays a few notes, and you play them back. It grows by one each time.</p>
          <div className="flex items-center justify-between gap-3">
            <Button variant="ghost" onClick={() => setGame('echo')}>Play</Button>
            <Stars n={Math.max(starsOf('game-echo', all), starsOf('game-echo-ear', all))} label="Echo the tune" />
          </div>
        </Card>
      </div>

      {open && (
        <Practice
          key={open.tune.id}
          score={open.score}
          sheet={open.sheet}
          piece={open.tune.id}
          teaches={(open.tune as Partial<Lesson>).teaches}
          first="learn"
          nextLabel={isLesson && after ? 'Next lesson' : undefined}
          onNext={after ? () => start(after) : undefined}
          onKept={refresh}
          onClose={() => { setOpen(null); refresh(); }}
        />
      )}
      {game === 'read' && <ReadTheNote onClose={() => { setGame(null); refresh(); }} />}
      {game === 'echo' && <EchoTheTune onClose={() => { setGame(null); refresh(); }} />}
    </div>
  );
}

function TuneRow({ n, tune, about, stars, marked, onOpen }: { n: number; tune: Tune; about?: string; stars: number; marked: boolean; onOpen: () => void }) {
  return (
    <li className="break-inside-avoid">
      <button type="button" onClick={onOpen} className="tap block w-full rounded-md px-1 py-2 text-left" data-tune={tune.id}>
        <span className="flex items-end gap-2">
          <span className="w-5 shrink-0 text-right text-sm tabular-nums" aria-hidden>{n}</span>
          <span className="font-bold leading-snug">{tune.title}{marked && <span className="ml-2 rounded-full px-2 py-0.5 text-xs font-bold" style={{ backgroundColor: 'var(--deep)', color: '#ffffff' }}>next</span>}</span>
          <span className="leader" aria-hidden />
          <Stars n={stars} label={tune.title} size={18} />
        </span>
        {about && <span className="block pl-7 text-sm leading-snug">{about}</span>}
      </button>
    </li>
  );
}
