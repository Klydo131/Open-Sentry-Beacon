'use client';

// Practising a piece, on an instrument rather than in a program (asked for on
// 22 December 2026): bright, round and flat, and it moves when it is played.
// From the top down:
//
//   the paper               the sheet, lit by a lamp where the music has got to
//   the metronome           its weight is the speed
//   three big buttons       Listen, Learn (it waits for you), Play (in time).
//                           Press one to begin, press it again to stop
//   the candles             lit by right notes; each brings another voice in
//   the tuning fork         gives a singer the first note
//   Sing                    the keys go away and the phone listens; what you
//                           sing is drawn over the notes as a pencil line
//
// THE TEACHER WAITS UNTIL THE END. While music plays in time only the notes
// caught are inked in; what was missed or wrong is ringed in red pencil after
// the last bar, because a correction in the middle of a line takes the eyes
// off it (docs/MUSIC-RESEARCH.md). The ear hears a wrong key at once anyway.
//
// The rules of what counts as right are in lib/music/practice.ts.
//
// NO PRESSURE, ON PURPOSE. No streaks, no lives, nothing lost by stopping. A
// score is shown to the person who played and kept only on their own phone.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CloseGlyph, StarGlyph } from '@/components/Glyph';
import { Candles } from '@/components/music/Candles';
import { Metronome, type MetronomeHandle } from '@/components/music/Metronome';
import { PracticeKeyboard } from '@/components/music/PracticeKeyboard';
import { SheetMusic, type SheetHandle } from '@/components/music/SheetMusic';
import { TIMBRES, TIMBRE_NAME, type Timbre } from '@/lib/music/audio';
import { TEMPO_MIN } from '@/lib/music/beat';
import { useKeySound } from '@/lib/music/key-sound';
import { starsFor } from '@/lib/music/lessons';
import type { Score } from '@/lib/music/musicxml';
import { NOTE_COLOUR, midiName } from '@/lib/music/notes';
import {
  Judge, Learner, barAt, barsStretch, beatOf, closeKeysFor, countInOf, hardBars, keysFor, oneAtATime, stepsOf, usualParts, type Mark,
  candlesFor,
  voicesFor,
} from '@/lib/music/practice';
import { keepResult, recordOf } from '@/lib/music/practice-store';
import { useScorePlayer, type Mix } from '@/lib/music/score-player';
import type { SheetSource } from '@/lib/music/sheet-map';
import { handful } from '@/lib/music/sparks';
import { HEARD_LATE_S, centsOff, timingWords, tuneWords } from '@/lib/music/timing';
import { useTuner } from '@/lib/music/tuner';

type Way = 'listen' | 'learn' | 'play';
const WAYS: { id: Way; label: string; about: string }[] = [
  { id: 'listen', label: 'Listen', about: 'hear it' },
  { id: 'learn', label: 'Learn', about: 'it waits' },
  { id: 'play', label: 'Play', about: 'in time' },
];
/** How many readings in a row must agree before the microphone's note counts. */
const STEADY = 3;

interface Result { way: Way; score: number; right: number; missed: number; wrong: number; kept: boolean; hard: { first: number; last: number } | null; said: string[] }

export function Practice({ score, sheet, piece, teaches, first = 'learn', nextLabel, onNext, onClose, onKept }: {
  score: Score;
  sheet?: SheetSource;
  /** What its results are kept under. */
  piece: string;
  /** What a lesson teaches, shown before it starts. */
  teaches?: string;
  first?: Way;
  nextLabel?: string;
  onNext?: () => void;
  onClose: () => void;
  onKept?: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const line = useRef<SheetHandle>(null);
  const standing = useRef<MetronomeHandle>(null);
  const counted = useRef<MetronomeHandle>(null);
  const player = useScorePlayer(score);
  const { play, stop, join, position, playing } = player;
  const tuner = useTuner();
  const { onReading, start: listenIn, stop: stopListening } = tuner;

  const [way, setWay] = useState<Way>(first);
  const [parts, setParts] = useState(() => usualParts(score));
  const bars = score.bars?.length || 1;
  const [stretch, setStretch] = useState<{ first: number; last: number }>({ first: 1, last: bars });
  const [percent, setPercent] = useState(100);
  const [clicks, setClicks] = useState(true);
  const [others, setOthers] = useState<'join' | 'all' | 'off'>('join');
  const [flames, setFlames] = useState(0);
  const [mine, setMine] = useState(false);
  const [hints, setHints] = useState(true);
  const [keys, setKeys] = useState(true);
  const [sound, setSound] = useState<Timbre>('piano');
  const [options, setOptions] = useState(false);
  const [speed, setSpeed] = useState(false);
  const [fork, setFork] = useState('');
  const [running, setRunning] = useState(false);
  const [marks, setMarks] = useState<Mark[]>([]);
  const [wanted, setWanted] = useState<number[]>([]);
  const [near, setNear] = useState<number[]>([]);
  const [progress, setProgress] = useState(0);
  const [counting, setCounting] = useState(0);
  const [result, setResult] = useState<Result | null>(null);
  const [problem, setProblem] = useState('');
  const [kept, setKept] = useState(() => recordOf(piece));

  const whole = stretch.first === 1 && stretch.last === bars;
  const range = useMemo(() => barsStretch(score, stretch.first, stretch.last), [score, stretch]);
  const steps = useMemo(() => stepsOf(score, parts, range), [score, parts, range]);
  const { low, high } = useMemo(() => keysFor(steps), [steps]);
  const every = useMemo(() => {
    const all = stepsOf(score, score.lines.map((l) => l.id));
    return { wide: keysFor(all), close: closeKeysFor(all) };
  }, [score]);
  const single = useMemo(() => oneAtATime(steps), [steps]);
  const hearing = tuner.status === 'listening';
  const bpm = Math.max(TEMPO_MIN, Math.round((score.tempo * percent) / 100));

  /** How far each reading of the voice was from its note, in hundredths of a semitone. */
  const tuned = useRef<number[]>([]);
  const learner = useRef<Learner | null>(null);
  const judge = useRef<Judge | null>(null);

  // The browser's own full-screen dialog: focus stays inside it, and Escape
  // or a phone's Back asks to leave.
  const leave = useRef(() => {});
  useEffect(() => {
    const el = dialog.current;
    if (!el) return undefined;
    const cancel = (e: Event) => { e.preventDefault(); leave.current(); };
    const closed = () => onClosed.current();
    el.addEventListener('cancel', cancel);
    el.addEventListener('close', closed);
    if (!el.open) el.showModal();
    return () => {
      el.removeEventListener('cancel', cancel);
      el.removeEventListener('close', closed);
      if (el.open) el.close();
    };
  }, []);
  const onClosed = useRef(onClose);
  onClosed.current = onClose;

  // A phone that dims in the middle of a slow piece stops the practice.
  useEffect(() => {
    if (!running) return undefined;
    type Lock = { release: () => Promise<void> };
    const nav = navigator as Navigator & { wakeLock?: { request: (kind: 'screen') => Promise<Lock> } };
    let lock: Lock | null = null;
    let gone = false;
    nav.wakeLock?.request('screen')
      .then((l) => { if (gone) void l.release().catch(() => {}); else lock = l; })
      .catch(() => { /* not offered here */ });
    return () => { gone = true; void lock?.release().catch(() => {}); };
  }, [running]);

  const keySound = useKeySound(sound);
  /** The Amen at the end of a hymn, given up if somebody leaves or plays on. */
  const amen = useRef<number[]>([]);
  const noAmen = () => { amen.current.forEach((t) => window.clearTimeout(t)); amen.current = []; };
  useEffect(() => noAmen, []);

  const finish = useCallback((of: Way, value: number, all: readonly Mark[], counts: { right: number; missed: number; wrong: number }, said: (string | null)[] = []) => {
    setRunning(false);
    setWanted([]);
    setNear([]);
    line.current?.show(null);
    standing.current?.swing(null);
    // Only the whole piece, with the parts it is meant for, is a result to keep.
    const full = whole && usualParts(score).every((p) => parts.includes(p));
    if (full) { setKept(keepResult(piece, of === 'learn' ? 'learn' : 'play', value)); onKept?.(); }
    // Show the page where the first correction is.
    const slip = all.filter((m) => m.kind !== 'right').sort((a, b) => a.at - b.at)[0];
    line.current?.show(slip?.at ?? range.from);
    line.current?.show(null);
    // A hymn well played ends as hymns do.
    if (of === 'play' && full && value >= 80 && piece.startsWith('hymn-')) {
      const home = [...score.lines.flatMap((l) => l.notes)].sort((a, b) => b.start - a.start || a.midi - b.midi)[0]?.midi;
      if (home !== undefined) amen.current = [[5, 9, 12, 17], [0, 7, 12, 16]].map((chord, i) => window.setTimeout(() => chord.forEach((n) => keySound.strike(home + n, i ? 3.5 : 1.6)), 500 + i * 1500));
    }
    setResult({ way: of, score: value, ...counts, kept: full, hard: whole || stretch.last - stretch.first > 1 ? hardBars(score, all) : null, said: said.filter((x) => x !== null) });
  }, [whole, score, parts, piece, onKept, stretch, range, keySound]);

  const halt = useCallback(() => {
    stop();
    learner.current = null;
    judge.current = null;
    setRunning(false);
    setWanted([]);
    setNear([]);
    setCounting(0);
    setFlames(0);
    line.current?.show(null);
    standing.current?.swing(null);
  }, [stop]);
  leave.current = () => { if (running) halt(); else dialog.current?.close(); };

  /** The learner moved: light the next keys and put the band over them. */
  const wait = useCallback(() => {
    const l = learner.current;
    if (!l) return;
    setMarks([...l.marks]);
    if (l.done) {
      learner.current = null;
      finish('learn', l.score, l.marks, { right: l.clean, missed: 0, wrong: l.steps.length - l.clean });
      return;
    }
    setWanted(l.wanted);
    setProgress(l.marks.length);
    line.current?.show(l.step!.at, true, l.wanted);
  }, [finish]);

  const begin = (of: Way = way, over: { first: number; last: number } = stretch) => {
    halt();
    noAmen();
    setWay(of);
    setStretch(over);
    setOptions(false);
    setSpeed(false);
    setFork('');
    line.current?.trace(null);
    tuned.current = [];
    setResult(null);
    setMarks([]);
    setFlames(0);
    setProgress(0);
    setProblem('');
    const part = barsStretch(score, over.first, over.last);
    const todo = stepsOf(score, parts, part);
    if (!todo.length && of !== 'listen') { setProblem('There are no notes for you in those bars. Choose others in Options.'); return; }
    if (of === 'learn') {
      learner.current = new Learner(todo);
      setRunning(true);
      wait();
      return;
    }
    const mix: Record<string, Mix> = {};
    for (const l of score.lines) mix[l.id] = of === 'listen' ? 'normal' : parts.includes(l.id) ? (mine ? 'normal' : 'off') : others === 'all' ? 'normal' : 'off';
    judge.current = of === 'play' ? new Judge(todo, bpm) : null;
    const ok = play(part.from, { countIn: of === 'play' ? countInOf(score.time) : 0, beat: beatOf(score.time), click: of === 'play' && clicks, to: part.to, mix });
    if (ok) setRunning(true);
    else setProblem('This phone would not start its sound. Try again.');
  };
  // The player reads its tempo and sound when it starts.
  const { setTempo, setTimbre } = player;
  useEffect(() => { setTempo(Math.round((score.tempo * percent) / 100)); setTimbre(sound); }, [percent, sound, score]); // eslint-disable-line react-hooks/exhaustive-deps -- both change only what is played next

  // THE CANDLES, AND THE CHOIR. Right notes light them, and each flame brings
  // in the next voice, from the bass up, until the whole choir is singing.
  const choir = useMemo(() => score.lines.filter((l) => !parts.includes(l.id)).reverse(), [score, parts]);
  const rightNow = marks.filter((m) => m.kind === 'right').length;
  const toFind = useMemo(() => steps.reduce((n, x) => n + x.notes.length, 0), [steps]);
  useEffect(() => { if (running) setFlames((n) => Math.max(n, candlesFor(rightNow, toFind))); }, [running, rightNow, toFind]);
  const singing = others === 'all' ? choir : others === 'join' ? choir.slice(0, voicesFor(flames, choir.length)) : [];
  const voices = singing.map((l) => l.id).join(' ');
  useEffect(() => { if (running && way === 'play' && voices) voices.split(' ').forEach(join); }, [running, way, voices, join]);
  /** While it waits, the voices that have joined sound under the note just found. */
  const underneath = (at: number) => {
    for (const l of singing) for (const n of l.notes) if (Math.abs(n.start - at) < 1e-3) keySound.strike(n.midi, Math.min(3, (n.length * 60) / bpm));
  };

  // Following the music, every frame.
  const at = useRef(-Infinity);
  // Listening, the piano under the sheet plays itself: the keys sounding now.
  const [sounding, setSounding] = useState<readonly number[]>([]);
  useEffect(() => {
    if (!running || way === 'learn') return undefined;
    let frame = 0;
    let shown = -1;
    let upcoming = -1;
    let ringing = '';
    at.current = range.from - 1;
    const beat = beatOf(score.time);
    const mineAt = (t: number) => steps.flatMap((x) => (x.at > t ? [] : x.notes.filter((n) => n.at + n.length > t).map((n) => n.midi)));
    const follow = () => {
      const now = position();
      if (now === null) {
        // Stopped by the phone locking is not the end of the piece.
        const j = judge.current;
        judge.current = null;
        if (at.current < range.to - 0.05) { halt(); return; }
        if (!j) { halt(); return; }
        j.pass(Infinity);
        setMarks([...j.marks]);
        finish('play', j.score, j.marks, j, [timingWords(j.timing), tuneWords(tuned.current)]);
        return;
      }
      at.current = now;
      const left = now < range.from ? Math.ceil((range.from - now) / beat - 0.02) : 0;
      if (left !== shown) { shown = left; setCounting(left); }
      standing.current?.swing((now - range.from) / beat);
      counted.current?.swing((now - range.from) / beat);
      const here = Math.max(range.from, Math.min(now, range.to));
      // Listening, every note lights; playing, only those that are yours.
      line.current?.show(here, false, way === 'play' ? (now < range.from ? [] : mineAt(here)) : undefined);
      if (way === 'listen') {
        const on = now < range.from ? [] : score.lines.flatMap((l) => l.notes.filter((n) => n.start <= here && here < n.start + n.length - Math.min(0.08, n.length / 4)).map((n) => n.midi));
        if (on.join() !== ringing) { ringing = on.join(); setSounding(on); }
      }
      const j = judge.current;
      if (j) {
        if (j.pass(now, hearing).length) setMarks([...j.marks]);
        let i = Math.max(0, upcoming);
        while (i < steps.length - 1 && steps[i].at < now - 0.05) i++;
        if (i !== upcoming) { upcoming = i; setNear(steps[i].notes.map((n) => n.midi)); setProgress(i); }
      }
      frame = requestAnimationFrame(follow);
    };
    frame = requestAnimationFrame(follow);
    return () => { cancelAnimationFrame(frame); setSounding([]); };
  }, [running, way, position, range, steps, score, hearing, finish, halt]);

  const down = (midi: number): boolean => {
    keySound.down(midi);
    const l = learner.current;
    if (l) {
      const before = l.step?.at;
      const how = l.press(midi, performance.now());
      if (how !== 'wrong') { if (l.step?.at !== before) underneath(before!); wait(); return true; }
      return false;
    }
    const j = judge.current;
    const now = j ? position() : null;
    if (!j || now === null || now < range.from - 0.5) return true;
    const mark = j.press(midi, now);
    setMarks([...j.marks]);
    return mark.kind === 'right';
  };

  // The microphone, for a real piano, a voice or any instrument.
  useEffect(() => {
    if (!hearing || !running) return undefined;
    let same = 0;
    let last = 0;
    let began: number | null = null;
    const late = (HEARD_LATE_S * bpm) / 60;
    return onReading((hz, now) => {
      if (!hz) { same = 0; return; }
      const sung = 69 + 12 * Math.log2(hz / 440);
      const midi = Math.round(sung);
      same = midi === last ? same + 1 : 1;
      if (same === 1) began = position();
      last = midi;
      if (same < STEADY) return;
      const l = learner.current;
      if (l) { if (l.hear(midi, now) !== 'nothing') { same = 0; wait(); } return; }
      const j = judge.current;
      const now2 = j ? position() : null;
      const where = now2 === null ? null : now2 - late;
      if (where !== null && where >= range.from) {
        // In the octave of the part, so a man reading a soprano line sees it on the notes.
        const target = [...steps].reverse().find((x) => x.at <= where)?.notes[0].midi ?? sung;
        line.current?.trace({ at: where, midi: sung + 12 * Math.round((target - sung) / 12) });
        const off = centsOff(sung, target);
        if (Math.abs(off) < 60 && tuned.current.length < 20_000) tuned.current.push(off);
      }
      if (j && where !== null && where >= range.from - 0.5 && j.hear(midi, where, began === null ? where : began - late)) setMarks([...j.marks]);
    });
  }, [hearing, running, onReading, wait, position, range, steps, bpm]);
  useEffect(() => { if (hearing && !single) stopListening(); }, [hearing, single, stopListening]);

  const pickBar = (moment: number) => {
    const n = barAt(score, moment);
    setStretch((s) => ({ first: n, last: Math.max(n, s.last) }));
    setResult(null);
    line.current?.show(barsStretch(score, n, n).from, true);
  };
  const togglePart = (id: string) => setParts((p) => (p.includes(id) ? (p.length > 1 ? p.filter((x) => x !== id) : p) : score.lines.map((l) => l.id).filter((x) => x === id || p.includes(x))));

  const giveNote = () => {
    const first = steps[0]?.notes[0].midi;
    if (first === undefined) return;
    keySound.strike(first, 2);
    setFork(midiName(first).replace(/\d+$/, ''));
  };
  const sing = () => {
    setProblem('');
    if (hearing) { stopListening(); return; }
    if (!single) { setProblem('A voice is one note at a time, and these notes sound together. Choose one part in Options.'); return; }
    void listenIn();
  };

  const showKeys = keys && !hearing && !options && !result;
  const listening = running && way === 'listen';
  const seen = listening && window.innerWidth < 560 ? every.close : every.wide;
  const lit = running && way === 'learn' && hints ? wanted : [];
  const bestStars = Math.max(starsFor(kept.play?.best ?? 0), Math.min(2, starsFor(kept.learn?.best ?? 0)));
  // In time, only what went right is shown until the end.
  const shown = running && way === 'play' ? marks.filter((m) => m.kind === 'right') : marks;
  const heard = tuner.status === 'denied' ? 'The microphone was refused. Allow it for this site in the browser’s settings.'
    : tuner.status === 'unavailable' ? 'This browser has no microphone to offer.' : problem;
  const company = others !== 'join' || !singing.length ? '' : singing.length === choir.length ? 'The whole choir is with you' : `${singing.at(-1)!.name} joins you`;
  const status = running
    ? (way === 'learn' ? `${learner.current ? steps.findIndex((x) => x.at === learner.current?.step?.at) + 1 : progress} of ${steps.length}${company && ` · ${company}`}` : way === 'listen' ? 'Listening' : company || 'Keep going to the end')
    : fork ? `Your first note is ${fork}` : hearing ? 'It hears you, and keeps nothing' : whole ? '' : `Bars ${stretch.first} to ${stretch.last}`;

  return (
    <dialog
      ref={dialog}
      aria-label={`Practise ${score.title}`}
      data-flames={flames}
      data-practice={running ? 'running' : result ? 'result' : 'ready'}
      className="practice m-0 h-full max-h-none w-full max-w-none overscroll-contain border-0 p-0 open:flex open:flex-col"
    >
      <div className="desk flex min-h-0 flex-1">
        <div className="relative min-w-0 flex-1">
          {sheet
            ? <SheetMusic rows source={sheet} title={score.title} marks={shown} handle={line} note={running ? undefined : teaches} onPick={running ? undefined : pickBar} className="h-full" />
            : <p className="sheet-paper h-full p-6 text-center">There is no sheet for this piece. Its notes still play.</p>}
          {running && counting > 0 && (
            <div className="pointer-events-none absolute inset-0 grid place-items-center" aria-live="assertive">
              <div className="counting text-center">
                <Metronome percent={percent} bpm={bpm} handle={counted} className="mx-auto w-24" />
                <p className="text-6xl font-extrabold leading-none" data-practice-count>{counting}</p>
              </div>
            </div>
          )}
          {speed && !running && (
            <div className="speed-card absolute bottom-3 left-3 z-10 p-3 lg:hidden"><Metronome percent={percent} onPercent={setPercent} bpm={bpm} /></div>
          )}
        </div>
        <aside className="hidden w-40 shrink-0 self-end px-3 pb-3 lg:block"><Metronome percent={percent} onPercent={setPercent} bpm={bpm} handle={standing} /></aside>
      </div>
      <header className="fallboard flex items-center gap-1 px-2">
        {!running && <button type="button" className="tap-sm grid w-11 shrink-0 place-items-center rounded-full" onClick={() => dialog.current?.close()} aria-label="Close practice"><CloseGlyph size={20} /></button>}
        {!running && !result && (
          <button type="button" className="tap-sm shrink-0 rounded-full px-2 text-sm font-bold tabular-nums lg:hidden" aria-expanded={speed} onClick={() => { setSpeed(!speed); setOptions(false); }} aria-label={`Speed, ♩ = ${bpm}`}>♩ = {bpm}</button>
        )}
        {((running && way !== 'listen') || result) && <Candles lit={flames} from={0} to={2} />}
        <div className="min-w-0 flex-1 text-center">
          <p className="piece-name">{score.title}</p>
          <p className="truncate text-xs tabular-nums" role="status" data-practice-progress>{status || (bestStars ? <Stars n={bestStars} label="Your best" size={13} centre /> : 'Listen, Learn or Play')}</p>
        </div>
        {!running && !result && <button type="button" className="tap-sm shrink-0 rounded-full px-2 text-sm font-bold" aria-expanded={options} onClick={() => { setOptions(!options); setSpeed(false); }}>Options</button>}
        {((running && way !== 'listen') || result) && <Candles lit={flames} from={2} to={4} />}
        {running && <button type="button" className="music-go tap-sm shrink-0 px-4 text-sm font-bold" onClick={halt}>■ Stop</button>}
      </header>

      {showKeys && (
        <PracticeKeyboard key={listening ? 'all' : 'mine'} sounding={listening ? sounding : undefined} low={listening ? seen.low : low} high={listening ? seen.high : high} lit={lit} near={near.length ? near : steps[0]?.notes.map((n) => n.midi)} onDown={down} onUp={keySound.up} className="practice-keys shrink-0" />
      )}

      {options && !running && (
        <div className="drawer grid max-h-[45dvh] gap-4 overflow-y-auto p-4 text-sm sm:grid-cols-2 lg:grid-cols-3" data-practice-options>
          <fieldset>
            <legend className="mb-1 font-bold">My part</legend>
            <div className="flex flex-wrap gap-2">
              {score.lines.map((l) => <Choice key={l.id} on={parts.includes(l.id)} onClick={() => togglePart(l.id)}>{l.name}</Choice>)}
            </div>
          </fieldset>
          <fieldset>
            <legend className="mb-1 font-bold">Bars</legend>
            <div className="flex flex-wrap items-center gap-2">
              <input type="number" inputMode="numeric" aria-label="First bar" min={1} max={bars} value={stretch.first} onChange={(e) => { const n = clampBar(e.target.value, bars); setStretch((s) => ({ first: n, last: Math.max(n, s.last) })); }} className="practice-field tap-sm w-16 rounded-lg px-2 text-base" />
              <span>to</span>
              <input type="number" inputMode="numeric" aria-label="Last bar" min={1} max={bars} value={stretch.last} onChange={(e) => { const n = clampBar(e.target.value, bars); setStretch((s) => ({ first: Math.min(n, s.first), last: n })); }} className="practice-field tap-sm w-16 rounded-lg px-2 text-base" />
              {!whole && <Choice on={false} onClick={() => setStretch({ first: 1, last: bars })}>Whole piece</Choice>}
            </div>
            <p className="mt-1">Or tap the paper to start there.</p>
          </fieldset>
          <fieldset>
            <legend className="mb-1 font-bold">What I hear in Play</legend>
            <div className="flex flex-wrap gap-2">
              <Choice on={clicks} onClick={() => setClicks(!clicks)}>Metronome</Choice>
              <Choice on={mine} onClick={() => setMine(!mine)}>My notes</Choice>
            </div>
          </fieldset>
          {choir.length > 0 && (
            <fieldset>
              <legend className="mb-1 font-bold">The other voices</legend>
              <div className="flex flex-wrap gap-2">
                <Choice on={others === 'join'} onClick={() => setOthers('join')}>Join as I play well</Choice>
                <Choice on={others === 'all'} onClick={() => setOthers('all')}>All the time</Choice>
                <Choice on={others === 'off'} onClick={() => setOthers('off')}>Silent</Choice>
              </div>
            </fieldset>
          )}
          <fieldset>
            <legend className="mb-1 font-bold">The keys</legend>
            <div className="flex flex-wrap gap-2">
              <Choice on={keys} onClick={() => setKeys(!keys)}>Show the piano</Choice>
              <Choice on={hints} onClick={() => setHints(!hints)}>Light the next keys</Choice>
            </div>
          </fieldset>
          <label className="block">
            <span className="mb-1 block font-bold">Sound</span>
            <select value={sound} onChange={(e) => setSound(e.target.value as Timbre)} className="practice-field tap-sm w-full max-w-60 rounded-lg px-3 text-base">
              {TIMBRES.map((t) => <option key={t} value={t}>{TIMBRE_NAME[t]}</option>)}
            </select>
          </label>
          <p className="self-end"><strong>Sing</strong> also hears your own piano or any instrument, one note at a time. In Play, wear headphones, so it hears you and not the phone.</p>
        </div>
      )}

      {result && !running
        ? <TeachersNote result={result} next={nextLabel && onNext ? { label: nextLabel, go: onNext } : null} onAgain={() => begin(result.way)} onPlay={() => begin('play')} onHard={(b) => begin('learn', b)} onDone={() => { setResult(null); setMarks([]); line.current?.trace(null); setStretch({ first: 1, last: bars }); }} />
        : (
          <footer className={`pedals ${running ? 'pedals-running' : ''}`}>
            {heard && !running && <p role="alert" className="mb-1 px-3 text-center text-sm font-semibold">{heard}</p>}
            <div className="flex items-end justify-center gap-2 px-2 sm:gap-4">
              {!running && <button type="button" className="pedal-side tap-sm" onClick={giveNote} disabled={!steps.length} data-practice-fork data-rings={fork ? '' : undefined}>
                <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden><path d="M8 2v7a4 4 0 0 0 8 0V2M12 13v9" /></svg>
                <span className="whitespace-nowrap">My note</span>
              </button>}
              <div className="flex items-end gap-2 sm:gap-3" role="group" aria-label="The pedals">
                {WAYS.filter((w) => !running || way === w.id).map((w) => {
                  const on = running && way === w.id;
                  return (
                    <button key={w.id} type="button" className="music-go pedal" aria-pressed={on} data-pedal={w.id} onClick={() => { if (on) halt(); else begin(w.id); }}>
                      <span className="text-base font-extrabold leading-tight">{on ? '■ Stop' : w.label}</span>
                      {!on && <span className="text-xs leading-tight">{w.id === first && teaches && !kept.learn && !kept.play ? 'start here' : w.about}</span>}
                    </button>
                  );
                })}
              </div>
              {!running && <button type="button" className="pedal-side tap-sm" aria-pressed={hearing} onClick={sing} disabled={tuner.status === 'asking'} data-practice-sing>
                <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden><path d="M4 12c2-3 5-4.500 8-3 3-1.500 6 0 8 3-2 4-5 5.500-8 5.500S6 16 4 12zM5 12h14" /></svg>
                {hearing ? 'Singing' : 'Sing'}
              </button>}
            </div>
          </footer>
        )}
    </dialog>
  );
}

const clampBar = (value: string, bars: number) => Math.max(1, Math.min(bars, Math.round(Number(value)) || 1));

function Choice({ on, onClick, disabled, children }: { on: boolean; onClick: () => void; disabled?: boolean; children: React.ReactNode }) {
  return (
    <button type="button" aria-pressed={on} disabled={disabled} onClick={onClick} className="practice-choice tap-sm px-3 text-sm font-bold disabled:opacity-50">
      <span aria-hidden>{on ? '✓ ' : ''}</span>{children}
    </button>
  );
}

export function Stars({ n, label, size = 20, pop = false, centre = false }: { n: number; label: string; size?: number; pop?: boolean; centre?: boolean }) {
  return (
    <span className={`flex shrink-0 ${centre ? 'justify-center' : ''}`} role="img" aria-label={`${label}: ${n} of 3 stars`} data-stars={n}>
      {[0, 1, 2].map((i) => (
        <span key={i} className={pop && i < n ? 'gold-star' : ''} style={{ color: i < n ? '#d99a1c' : '#8c8577', rotate: pop ? `${[-9, 4, 11][i]}deg` : undefined, animationDuration: pop ? `${0.3 + i * 0.18}s` : undefined }}><StarGlyph size={size} filled={i < n} /></span>
      ))}
    </span>
  );
}

/** What a teacher leaves on the piano: a line in pencil and gold stars. */
function TeachersNote({ result, next, onAgain, onPlay, onHard, onDone }: {
  result: Result;
  next: { label: string; go: () => void } | null;
  onAgain: () => void;
  onPlay: () => void;
  onHard: (bars: { first: number; last: number }) => void;
  onDone: () => void;
}) {
  const { way, score, right, missed, wrong, kept, hard, said: heard } = result;
  const stars = way === 'learn' ? Math.min(2, starsFor(score)) : starsFor(score);
  const slip = useRef<HTMLElement | null>(null);
  useEffect(() => { handful(slip.current, stars, NOTE_COLOUR); }, [stars]);
  const said = score >= 95 ? 'Beautiful. Every note in its place.'
    : score >= 80 ? 'Very good. Nearly there.'
      : score >= 50 ? 'Good going. It is coming together.'
        : 'A good start. Slow it down and go again.';
  const button = 'tap-sm px-4 text-base font-bold';
  const forward = next && stars > 0;
  return (
    <section ref={slip} className="note-slip sheet-paper" data-practice-result aria-label="How it went">
      <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1">
        <Stars n={stars} label="This time" size={38} pop />
        <div role="status" className="text-center">
          <p className="text-2xl font-extrabold leading-tight">{said}</p>
          <p className="text-sm">
            <strong className="tabular-nums">{score}%.</strong>{' '}
            {way === 'learn'
              ? `${right} of ${right + wrong} found first time.${stars === 2 ? ' Play it in time to earn the third star.' : ''}`
              : `${right} right, ${missed} missed, ${wrong} not in the music.`}
            {!kept && ' Play the whole piece to keep a score.'}
          </p>
          {heard.map((line) => <p key={line} className="text-sm font-semibold" data-practice-said>{line}</p>)}
        </div>
      </div>
      <div className="mt-2 flex flex-wrap justify-center gap-2">
        {forward && <button type="button" className={`${button} music-go`} onClick={next.go}>{next.label}</button>}
        {way === 'learn' && <button type="button" className={`${button} ${forward ? 'practice-choice' : 'music-go'}`} onClick={onPlay}>Now play it</button>}
        {hard && score < 95 && <button type="button" className={`${button} practice-choice`} onClick={() => onHard(hard)}>Learn bars {hard.first} and {hard.last}</button>}
        <button type="button" className={`${button} practice-choice`} onClick={onAgain}>Try again</button>
        <button type="button" className={`${button} underline`} onClick={onDone}>Clear the marks</button>
      </div>
    </section>
  );
}
