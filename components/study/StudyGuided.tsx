'use client';

// Guided study (lib/study/guided.ts): a passage read aloud by a person, each
// verse lit as it is spoken, then four questions, one to a screen.

import { useEffect, useId, useRef, useState } from 'react';
import { CheckGlyph, ChevronLeftGlyph, ChevronGlyph, CopyGlyph, PauseGlyph, PlayGlyph } from '@/components/Glyph';
import { usePlayer } from '@/lib/player';
import { addToDraft, draftKey } from '@/lib/drafts';
import { firstName, oneQuestion, oneThing, type Companion } from '@/lib/one-thing';
import { copyText } from '@/lib/share';
import { VERSIONS, flat, readBook } from '@/lib/study/bible';
import { ANSWER_KEYS, ANSWER_MAX, BOOK, MEETINGS, READER, headings, placeOf, readingKept, readingOf, verseAt, type AnswerKey, type Answers, type Meeting } from '@/lib/study/guided';
import { openTalk } from '@/lib/talk-open';
import type { Role } from '@/lib/types';

const SLOW = 'beacon-reading-slow';
const clockOf = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

/** The passage, with its reader. Mounted once a meeting, so moving between steps keeps the place. */
function Passage({ meeting, verses, hidden }: { meeting: Meeting; verses: string[]; hidden: boolean }) {
  const [state, setState] = useState<'still' | 'fetching' | 'playing'>('still');
  const [now, setNow] = useState(0);
  const [long, setLong] = useState(0);
  const [slow, setSlow] = useState(false);
  const [kept, setKept] = useState(true);
  const [trouble, setTrouble] = useState('');
  const sound = useRef<HTMLAudioElement | null>(null);
  const address = useRef('');
  const gone = useRef(false);
  const lit = useRef<HTMLButtonElement | null>(null);
  const player = usePlayer();

  useEffect(() => {
    gone.current = false;
    try { setSlow(localStorage.getItem(SLOW) === '1'); } catch { /* the usual pace */ }
    readingKept(meeting).then((k) => { if (!gone.current) setKept(k); }, () => setKept(false));
    return () => {
      gone.current = true;
      sound.current?.pause();
      sound.current = null;
      if (address.current) URL.revokeObjectURL(address.current);
      address.current = '';
    };
  }, [meeting]);

  // Put away with the passage: a voice reading what is meant to be remembered gives it away.
  useEffect(() => { if (hidden) sound.current?.pause(); }, [hidden]);

  const speaking = state === 'playing' || now > 0 ? verseAt(meeting, now) : 0;
  useEffect(() => {
    if (state !== 'playing' || !lit.current) return;
    const box = lit.current.closest('[data-study-scroll]');
    const spot = lit.current.getBoundingClientRect();
    if (!box || (spot.top > 120 && spot.bottom < window.innerHeight - 160)) return;
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    lit.current.scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' });
  }, [speaking, state]);

  const play = async (from?: number) => {
    setTrouble('');
    if (player?.playing) player.toggle();
    try {
      if (!sound.current) {
        setState('fetching');
        const blob = await readingOf(meeting);
        if (gone.current) return;
        setKept(true);
        address.current = URL.createObjectURL(blob);
        const el = new Audio(address.current);
        el.ontimeupdate = () => setNow(el.currentTime);
        el.onloadedmetadata = () => setLong(el.duration);
        el.onplay = () => setState('playing');
        el.onpause = () => setState('still');
        el.onended = () => { el.currentTime = 0; setNow(0); };
        sound.current = el;
      }
      const el = sound.current;
      el.playbackRate = slow ? 0.85 : 1;
      if (from !== undefined) { el.currentTime = from; setNow(from); }
      await el.play();
    } catch (cause) {
      if (gone.current) return;
      setState('still');
      // Some browsers want the press again once the sound has arrived.
      setTrouble(cause instanceof DOMException && cause.name === 'NotAllowedError' ? 'It is ready. Press Play once more.'
        : 'The reading needs a connection the first time. You can still read it below.');
    }
  };
  const pace = () => {
    setSlow(!slow);
    if (sound.current) sound.current.playbackRate = slow ? 1 : 0.85;
    try { localStorage.setItem(SLOW, slow ? '0' : '1'); } catch { /* this visit only */ }
  };

  if (hidden) return null;
  const playing = state === 'playing';
  return (
    <div data-guided-passage>
      <div className="sr-guided-player" role="group" aria-label={`${placeOf(meeting)}, read aloud`}>
        <button type="button" className="sr-guided-play" data-guided-play disabled={state === 'fetching'}
          aria-label={playing ? 'Pause' : now > 0 ? 'Go on listening' : 'Listen'}
          onClick={() => { if (playing) sound.current?.pause(); else void play(); }}>
          {playing ? <PauseGlyph size={26} /> : <PlayGlyph size={26} />}
        </button>
        <span className="min-w-0 flex-1">
          <span className="sr-guided-said">{state === 'fetching' ? 'Getting the reading…' : playing || now > 0 ? `Verse ${speaking || meeting.from}` : 'Listen'}</span>
          <span className="sr-guided-time">{long ? `${clockOf(now)} of ${clockOf(long)}` : `Read by ${READER}${kept ? '' : '. 1 to 2 MB'}`}</span>
          <span aria-hidden className="sr-guided-bar"><span style={{ transform: `scaleX(${long ? Math.min(1, now / long) : 0})` }} /></span>
        </span>
        <button type="button" className="sr-bible-button tap-sm" aria-pressed={slow} data-guided-slow onClick={pace}>{slow ? 'Usual pace' : 'Slower'}</button>
      </div>
      {trouble && <p role="status" className="sr-guided-trouble">{trouble}</p>}
      <div className="sr-bible-text sr-guided-text">
        {verses.map((words, i) => {
          const n = meeting.from + i;
          const on = speaking === n;
          return (
            <button key={n} type="button" ref={on ? lit : undefined} className="sr-verse sr-guided-verse" data-guided-verse={n} data-lit={on || undefined}
              aria-current={on ? 'true' : undefined} onClick={() => void play(meeting.at[i])}>
              <span className="sr-verse-n">{n}</span>{flat(words)}
            </button>
          );
        })}
      </div>
      <p className="sr-bible-foot-note">
        Tap a verse to hear it from there. The words are the {VERSIONS.kjv.name}.
      </p>
    </div>
  );
}

/** Tell somebody you already talk with. One person is one press; several are named. */
function Tell({ what, verb, people, onPick }: { what: string; verb: 'Tell' | 'Ask'; people: Companion[]; onPick: (p: Companion) => void }) {
  const [open, setOpen] = useState(false);
  const one = people.length === 1 ? people[0] : null;
  return (
    <div data-guided-tell={verb}>
      <button type="button" className="sr-bible-button tap" aria-expanded={one ? undefined : open} onClick={() => (one ? onPick(one) : setOpen(!open))}>
        {verb} {one ? firstName(one.name) : 'somebody'} {what}
      </button>
      {!one && open && (
        <ul className="sr-guided-who" aria-label="Who">
          {people.map((p) => <li key={p.pairingId}><button type="button" className="sr-bible-button tap-sm" onClick={() => onPick(p)}>{p.name}</button></li>)}
        </ul>
      )}
    </div>
  );
}

const STEPS = ['Listen', 'Look', 'Say it', 'Live it', 'Ask'] as const;

function Steps({ me, meeting, role, companions, load, onKeep, onOpenPage, onBack }: {
  me: string;
  companions: () => Promise<Companion[]>;
  meeting: Meeting;
  role: Role;
  load: (m: Meeting) => Promise<Answers>;
  onKeep: (m: Meeting, answers: Answers) => Promise<string | null>;
  onOpenPage: (m: Meeting) => void;
  onBack: () => void;
}) {
  const [step, setStep] = useState(0);
  const [verses, setVerses] = useState<string[] | null>(null);
  const [answers, setAnswers] = useState<Answers | null>(null);
  const [trouble, setTrouble] = useState('');
  const [peek, setPeek] = useState(false);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState('');
  const [again, setAgain] = useState(0);
  const [people, setPeople] = useState<Companion[]>([]);
  const head = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);
  const saved = useRef('');
  const latest = useRef<Answers | null>(null);
  latest.current = answers;
  const id = useId();
  const titles = headings(role);

  useEffect(() => {
    let here = true;
    setTrouble('');
    load(meeting).then((a) => { if (here) { saved.current = JSON.stringify(a); setAnswers(a); } },
      () => { if (here) setTrouble('What you wrote before could not be opened. Try again when you have a signal.'); });
    return () => { here = false; };
    // `load` belongs to the room and does not change what is loaded.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [meeting, again]);

  useEffect(() => {
    let here = true;
    readBook('kjv', BOOK).then((b) => { if (here) setVerses(b.c[meeting.chapter - 1].slice(meeting.from, meeting.to + 1)); },
      () => { if (here) setTrouble('This passage needs a connection the first time. Try again when you have a signal.'); });
    return () => { here = false; };
  }, [meeting, again]);

  /** Kept on the page, if anything has changed since the last time. */
  const keep = async (): Promise<boolean> => {
    const mine = latest.current;
    if (!mine) return false;
    const text = JSON.stringify(mine);
    if (text === saved.current) return true;
    const why = await onKeep(meeting, mine);
    if (why) { setTrouble(why); return false; }
    saved.current = text;
    setTrouble('');
    return true;
  };
  const keepNow = useRef(keep);
  keepNow.current = keep;
  // Put away the app, close the tab, go Back: what is written goes to the page first.
  useEffect(() => {
    const away = () => { if (document.visibilityState === 'hidden') void keepNow.current(); };
    document.addEventListener('visibilitychange', away);
    return () => { document.removeEventListener('visibilitychange', away); void keepNow.current(); };
  }, []);

  useEffect(() => {
    if (!moved.current) return;
    head.current?.closest('[data-study-scroll]')?.scrollTo({ top: 0 });
    head.current?.focus({ preventScroll: true });
  }, [step]);

  // Who they could tell, asked for only at the end. With no signal there is
  // nobody to name, and the question can still be copied.
  const finished = step === STEPS.length;
  useEffect(() => {
    if (!finished) return undefined;
    let here = true;
    companions().then((all) => { if (here) setPeople(all); }, () => undefined);
    return () => { here = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [finished]);
  const tell = (p: Companion, words: string) => {
    const key = draftKey(p.pairingId, me);
    if (key) addToDraft(key, words);
    openTalk(p.pairingId, true);
  };

  const go = async (to: number) => {
    if (busy) return;
    setBusy(true);
    const kept = await keep();
    setBusy(false);
    if (!kept) return;
    moved.current = true;
    setPeek(false);
    setCopied('');
    setStep(to);
  };

  if (!verses || !answers) {
    return (
      <div className="sr-review" data-study-guided>
        <button type="button" className="sr-bible-link sr-bible-back tap-sm" onClick={onBack}><ChevronLeftGlyph size={18} />All seven</button>
        <p className="sr-bible-quiet" role="status">{trouble || 'Opening…'}</p>
        {trouble && <p className="text-center"><button type="button" className="sr-bible-button tap" onClick={() => setAgain(again + 1)}>Try again</button></p>}
      </div>
    );
  }

  const field = (key: AnswerKey, hint: string) => (
    <textarea id={`${id}-${key}`} className="sr-guided-box" data-guided-answer={key} rows={4} maxLength={ANSWER_MAX} value={answers[key]}
      aria-describedby={`${id}-hint`} placeholder={hint} onChange={(e) => setAnswers({ ...answers, [key]: e.target.value })} onBlur={() => void keep()} />
  );
  const guide = role === 'ds';
  const asks: Record<number, { key: AnswerKey; title: string; hint: string; box: string }> = {
    1: { key: 'look', title: meeting.look, hint: 'There is no wrong thing to notice.', box: 'I noticed…' },
    2: { key: 'say', title: meeting.say, hint: 'The passage is put away for now. Saying it from memory is what helps it stay.', box: 'In my own words…' },
    3: { key: 'live', title: 'What is one thing you will do this week because of this?', hint: 'Small and real: who, when, or where.', box: 'This week I will…' },
    4: { key: 'ask', title: guide ? 'What do you want to ask your Guide?' : 'What would you like to ask when you meet?', hint: guide ? 'Anything you wonder about. Nobody sees it unless you share it.' : 'A question with no quick answer opens the best talks. Nobody sees it unless you share it.', box: 'I wonder…' },
  };
  const ask = asks[step];

  return (
    <div className="sr-review sr-guided" data-study-guided={meeting.id} data-guided-step={finished ? 'done' : STEPS[step]}>
      <button type="button" className="sr-bible-link sr-bible-back tap-sm" onClick={() => { void keep(); onBack(); }}><ChevronLeftGlyph size={18} />All seven</button>
      {!finished && (
        <ol className="sr-guided-steps" aria-label="Steps">
          {STEPS.map((name, n) => (
            <li key={name} aria-current={n === step ? 'step' : undefined} data-past={n < step || undefined}><span>{name}</span></li>
          ))}
        </ol>
      )}

      <h1 ref={head} tabIndex={-1} className="sr-title sr-guided-title">{finished ? 'It is on your page.' : step === 0 ? meeting.who : ask.title}</h1>
      {step === 0 && <p className="sr-subtitle mt-1">{placeOf(meeting)}. Listen first, the way you would listen to a friend.</p>}

      {ask && (
        <>
          <label className="sr-only" htmlFor={`${id}-${ask.key}`}>{ask.title}</label>
          <p id={`${id}-hint`} className="sr-bible-above">{ask.hint}</p>
          {field(ask.key, ask.box)}
          {step > 1 && (
            <button type="button" className="sr-bible-link tap-sm sr-guided-peek" aria-expanded={peek} onClick={() => setPeek(!peek)}>
              {peek ? 'Put the passage away' : 'Look at the passage again'}
            </button>
          )}
        </>
      )}

      {finished && (
        <section className="sr-guided-done" data-guided-done>
          <p className="sr-bible-above">Only you can read it. You can change it whenever you like.</p>
          <dl>
            {ANSWER_KEYS.filter((k) => answers[k].trim()).map((k) => (
              <div key={k}><dt>{titles[k]}</dt><dd>{answers[k].trim()}</dd></div>
            ))}
          </dl>
          {ANSWER_KEYS.every((k) => !answers[k].trim()) && <p className="sr-bible-quiet">You listened, and that is a good beginning. Nothing was written down.</p>}
          {people.length > 0 && (answers.live.trim() || answers.ask.trim()) && (
            <div className="sr-guided-tell" data-guided-share>
              {answers.live.trim() && <Tell verb="Tell" what="my one thing" people={people} onPick={(p) => tell(p, oneThing(meeting, answers.live, role))} />}
              {answers.ask.trim() && <Tell verb="Ask" what="my question" people={people} onPick={(p) => tell(p, oneQuestion(meeting, answers.ask))} />}
              <p>It goes in your message box first, to change as you like. Nothing is sent until you press Send.</p>
            </div>
          )}
          {!people.length && answers.ask.trim() && (
            <p className="sr-guided-take">
              <button type="button" className="sr-bible-button tap" onClick={async () => {
                setCopied(await copyText(answers.ask.trim()) ? (guide ? 'Copied. Paste it in a message to your Guide, or ask it when you meet.' : 'Copied. Paste it where you need it.')
                  : 'It could not be copied here. Open your page and copy it from there.');
              }}><CopyGlyph size={18} className="mr-1.5" />Copy my question</button>
              <span role="status">{copied}</span>
            </p>
          )}
        </section>
      )}

      {/* ONE READER FOR THE WHOLE MEETING: put away, never unmounted, so its place is kept. */}
      <Passage meeting={meeting} verses={verses} hidden={finished || (step > 1 && !peek)} />

      {trouble && <p role="alert" className="sr-note sr-note--trouble mt-4">{trouble}</p>}
      <div className="sr-guided-foot">
        {step > 0 && <button type="button" className="sr-bible-button tap" disabled={busy} onClick={() => void go(step - 1)}>Back</button>}
        {!finished && <button type="button" className="sr-bible-button sr-bible-button--main tap" data-guided-next disabled={busy} onClick={() => void go(step + 1)}>{step === STEPS.length - 1 ? 'Finish' : 'Next'}<ChevronGlyph size={18} className="ml-1" /></button>}
        {finished && ANSWER_KEYS.some((k) => answers[k].trim()) && <button type="button" className="sr-bible-button sr-bible-button--main tap" data-guided-page onClick={() => onOpenPage(meeting)}>Open my page</button>}
      </div>
    </div>
  );
}

export function StudyGuided({ me, companions, role, begun, load, onKeep, onOpenPage }: {
  role: Role;
  me: string;
  /** The people this reader already has a conversation with. */
  companions: () => Promise<Companion[]>;
  /** The meetings that have a page. */
  begun: string[];
  load: (m: Meeting) => Promise<Answers>;
  /** Null when it is kept; else why not. */
  onKeep: (m: Meeting, answers: Answers) => Promise<string | null>;
  onOpenPage: (m: Meeting) => void;
}) {
  const [open, setOpen] = useState<Meeting | null>(null);
  if (open) return <Steps key={open.id} me={me} companions={companions} meeting={open} role={role} load={load} onKeep={onKeep} onOpenPage={onOpenPage} onBack={() => setOpen(null)} />;
  return (
    <div className="sr-review sr-guided" data-study-guided="">
      <h1 className="sr-title">Meet Jesus</h1>
      <p className="sr-subtitle mt-1">Seven people met him, and none went away the same. Take one at a time, in any order. About ten minutes each.</p>
      <ol className="sr-guided-list">
        {MEETINGS.map((m, i) => {
          const had = begun.includes(m.id);
          return (
            <li key={m.id}>
              <button type="button" className="sr-guided-row" data-guided-open={m.id} onClick={() => setOpen(m)}>
                <span aria-hidden className="sr-guided-n" data-begun={had || undefined}>{had ? <CheckGlyph size={20} /> : i + 1}</span>
                <span className="min-w-0 flex-1">
                  <span className="sr-start-title block">{m.who}</span>
                  <span className="sr-start-about block">{m.about}</span>
                  <span className="sr-guided-place">{placeOf(m)}{had ? ' · You have a page on this' : ''}</span>
                </span>
                <ChevronGlyph size={18} />
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

