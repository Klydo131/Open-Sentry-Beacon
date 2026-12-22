'use client';

// Two short games for the ear and the eye, on the whole screen:
//
//   Read the note   a note on the staff; press its key. Ten, then a score.
//   Echo the tune   hear a few notes, play them back; one longer each time.
//
// No clock and no lives (lib/music/games.ts): a wrong key shows the right one
// and the game goes on, because the point is to know it next time.

import { useCallback, useEffect, useRef, useState } from 'react';
import { CloseGlyph } from '@/components/Glyph';
import { PracticeKeyboard } from '@/components/music/PracticeKeyboard';
import { Stars } from '@/components/music/Practice';
import type { Engraved } from '@/lib/music/engrave';
import { ECHO_MAX, NOTE_LEVELS, ROUND, echoed, longerTune, newTune, nextNote, noteTune, type NoteLevel } from '@/lib/music/games';
import { useKeySound } from '@/lib/music/key-sound';
import { starsFor } from '@/lib/music/lessons';
import { midiName } from '@/lib/music/notes';
import { keepResult } from '@/lib/music/practice-store';
import { musicXmlOf } from '@/lib/music/tunes';

function Screen({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const closed = () => close.current();
    el.addEventListener('close', closed);
    if (!el.open) el.showModal();
    return () => { el.removeEventListener('close', closed); if (el.open) el.close(); };
  }, []);
  return (
    <dialog ref={ref} aria-label={title} data-game className="practice m-0 h-full max-h-none w-full max-w-none overscroll-contain border-0 p-0 open:flex open:flex-col">
      <header className="fallboard flex items-center gap-2 px-3">
        <span className="w-11 shrink-0" aria-hidden />
        <p className="piece-name min-w-0 flex-1 truncate text-center">{title}</p>
        <button type="button" className="tap-sm grid w-11 shrink-0 place-items-center rounded-full hover:bg-white/10" onClick={() => ref.current?.close()} aria-label="Close the game"><CloseGlyph size={20} /></button>
      </header>
      {children}
    </dialog>
  );
}

const nameOf = (midi: number) => midiName(midi).replace(/\d+$/, '');
const go = 'music-go tap px-6 text-base font-bold';
const other = 'practice-choice tap px-5 text-base font-bold';

export function ReadTheNote({ onClose }: { onClose: () => void }) {
  const sound = useKeySound();
  const [level, setLevel] = useState<NoteLevel>(NOTE_LEVELS[0]);
  const [note, setNote] = useState<number | null>(null);
  const [asked, setAsked] = useState(0);
  const [right, setRight] = useState(0);
  /** The first answer was wrong: the key is shown, and pressing it goes on. */
  const [slip, setSlip] = useState<number | null>(null);
  const [said, setSaid] = useState('');
  const paper = useRef<HTMLDivElement>(null);
  const over = asked >= ROUND;

  const begin = (l: NoteLevel) => {
    setLevel(l);
    setAsked(0);
    setRight(0);
    setSlip(null);
    setSaid('Which key is this?');
    setNote(nextNote(l, null, Math.random));
  };

  useEffect(() => {
    const el = paper.current;
    if (note === null || !el) return undefined;
    let live = true;
    let drawn: Engraved | null = null;
    void import('@/lib/music/engrave')
      .then((m) => m.engrave(el, musicXmlOf(noteTune(level, note))))
      .then((e) => { drawn = e; if (live) e.draw(window.innerHeight < 480 ? 1 : 1.8); else e.destroy(); })
      .catch(() => { if (live) setSaid('The note could not be drawn. Check the connection and open the game again.'); });
    return () => { live = false; drawn?.destroy(); };
  }, [note, level]);

  const press = (midi: number): boolean => {
    sound.down(midi);
    if (note === null || over) return true;
    if (midi !== note) {
      if (slip === null) setSlip(midi);
      setSaid(`That was ${nameOf(midi)}. This one is ${nameOf(note)}: press the lit key.`);
      return false;
    }
    const first = slip === null;
    const n = asked + 1;
    const score = right + (first ? 1 : 0);
    setRight(score);
    setAsked(n);
    setSlip(null);
    if (n >= ROUND) { keepResult(`game-read-${level.id}`, 'play', (100 * score) / ROUND); setNote(null); setSaid(''); return true; }
    setSaid(first ? `Yes, ${nameOf(note)}.` : `${nameOf(note)}, that is it.`);
    setNote(nextNote(level, note, Math.random));
    return true;
  };

  return (
    <Screen title="Read the note" onClose={onClose}>
      <div className="desk flex min-h-0 flex-1 flex-col items-center justify-center gap-4 overflow-y-auto p-4 text-center">
        {note === null ? (
          <>
            {over && (
              <div role="status">
                <div className="flex justify-center"><Stars n={starsFor((100 * right) / ROUND)} label="This time" size={40} pop /></div>
                <p className="text-2xl font-extrabold">{right} of {ROUND} at first look</p>
              </div>
            )}
            <p className="max-w-md">{over ? 'Again, or something new?' : 'A note appears on the staff. Press its key. Take all the time you like.'}</p>
            <div className="flex flex-wrap justify-center gap-2">
              {NOTE_LEVELS.map((l, i) => <button key={l.id} type="button" className={i === (over ? NOTE_LEVELS.indexOf(level) : 0) ? go : other} onClick={() => begin(l)}>{l.label}</button>)}
            </div>
          </>
        ) : (
          <>
            <div ref={paper} className="sheet-paper flash-card w-64 max-w-full shrink-0 overflow-hidden p-2" role="img" aria-label={`A note on the ${level.clef} staff`} data-read-note={note} />
            <p role="status" className="min-h-6 pt-2 font-semibold sm:min-h-12">{said}</p>
            <p className="game-count text-sm tabular-nums">{asked + 1} of {ROUND}</p>
          </>
        )}
      </div>
      {note !== null && (
        <PracticeKeyboard
          low={level.clef === 'bass' ? 36 : 60} high={level.id === 'five' ? 71 : level.clef === 'bass' ? 60 : 83}
          lit={slip === null ? [] : [note]} near={[note]} names={level.id === 'five'} onDown={press} onUp={sound.up} className="practice-keys shrink-0"
        />
      )}
    </Screen>
  );
}

export function EchoTheTune({ onClose }: { onClose: () => void }) {
  const sound = useKeySound();
  const [ears, setEars] = useState(false);
  const [tune, setTune] = useState<number[]>([]);
  const [phase, setPhase] = useState<'ready' | 'hear' | 'answer' | 'over'>('ready');
  const [lit, setLit] = useState<number[]>([]);
  const [said, setSaid] = useState('');
  const [best, setBest] = useState(0);
  const played = useRef<number[]>([]);
  const tries = useRef(0);
  const timers = useRef<number[]>([]);
  const wait = useCallback((ms: number, then: () => void) => { timers.current.push(window.setTimeout(then, ms)); }, []);
  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);

  const hear = (t: number[], show: boolean) => {
    timers.current.forEach((x) => window.clearTimeout(x));
    timers.current = [];
    played.current = [];
    setPhase('hear');
    setSaid('Listen…');
    t.forEach((midi, i) => {
      wait(350 + i * 600, () => { sound.strike(midi, 0.5); if (show) setLit([midi]); });
      wait(350 + i * 600 + 480, () => setLit([]));
    });
    wait(350 + t.length * 600, () => { setPhase('answer'); setSaid('Now you.'); });
  };
  const begin = (byEar: boolean) => {
    setEars(byEar);
    setBest(0);
    tries.current = 0;
    const t = newTune(Math.random);
    setTune(t);
    hear(t, !byEar);
  };
  const end = (longest: number) => {
    setPhase('over');
    setSaid('');
    keepResult(ears ? 'game-echo-ear' : 'game-echo', 'play', Math.round((100 * longest) / ECHO_MAX));
  };

  const press = (midi: number): boolean => {
    sound.down(midi);
    if (phase !== 'answer') return true;
    played.current = [...played.current, midi];
    const how = echoed(tune, played.current);
    if (how === 'so far') return true;
    setPhase('hear');
    if (how === 'right') {
      const longest = tune.length;
      setBest(longest);
      tries.current = 0;
      if (longest >= ECHO_MAX) { wait(700, () => end(longest)); return true; }
      setSaid(`Yes! ${longest} notes. One more…`);
      const t = longerTune(tune, Math.random);
      setTune(t);
      wait(900, () => hear(t, !ears));
      return true;
    }
    tries.current += 1;
    if (tries.current >= 3) { wait(700, () => end(best)); return false; }
    setSaid('Not quite. Hear it again.');
    // The second hearing always shows the keys.
    wait(1000, () => hear(tune, true));
    return false;
  };

  return (
    <Screen title="Echo the tune" onClose={onClose}>
      <div className="desk flex min-h-0 flex-1 flex-col items-center justify-center gap-4 overflow-y-auto p-4 text-center" data-echo={phase} data-echo-tune={phase === 'answer' ? tune.join(' ') : undefined}>
        {phase === 'ready' || phase === 'over' ? (
          <>
            {phase === 'over' && (
              <div role="status">
                <div className="flex justify-center"><Stars n={starsFor((100 * best) / ECHO_MAX)} label="This time" size={40} pop /></div>
                <p className="text-2xl font-extrabold">{best ? `You echoed ${best} notes` : 'A tricky one. Go again?'}</p>
              </div>
            )}
            <p className="max-w-md">Hear a little tune and play it back. Each time it grows by one note.</p>
            <div className="flex flex-wrap justify-center gap-2">
              <button type="button" className={go} onClick={() => begin(false)}>Show me the keys</button>
              <button type="button" className={other} onClick={() => begin(true)}>By ear only</button>
            </div>
          </>
        ) : (
          <>
            <p role="status" className="text-4xl font-extrabold">{said}</p>
            <p className="opacity-85">{tune.length} notes</p>
            {phase === 'answer' && <button type="button" className={other} onClick={() => hear(tune, !ears)}>Hear it again</button>}
          </>
        )}
      </div>
      {phase !== 'ready' && phase !== 'over' && (
        <PracticeKeyboard low={60} high={71} lit={lit} onDown={press} onUp={sound.up} className="practice-keys shrink-0" />
      )}
    </Screen>
  );
}
