'use client';

// Listen: a lesson read aloud by a voice already on this device (lib/listen.ts).
// One lesson speaks at a time, and leaving the page stops it.

import { useEffect, useRef, useState } from 'react';
import { canTrustVoices, languageOf, piecesOf, voiceFor } from '@/lib/listen';

const SLOW = 'beacon-listen-slow';

/** The voices, waiting a moment for browsers that fetch their list on asking. */
function voices(): Promise<SpeechSynthesisVoice[]> {
  const now = speechSynthesis.getVoices();
  if (now.length) return Promise.resolve(now);
  return new Promise((done) => {
    const answer = () => { clearTimeout(late); speechSynthesis.removeEventListener('voiceschanged', answer); done(speechSynthesis.getVoices()); };
    const late = setTimeout(answer, 1500);
    speechSynthesis.addEventListener('voiceschanged', answer);
  });
}

// Whoever has the voice now, so a second lesson can quiet the first, and
// closing one that is silent does not cut off another.
interface Speaker { hush: () => void }
let speaker: Speaker | null = null;

export function Listen({ title, body }: { title: string; body: string }) {
  const [here, setHere] = useState(false);
  const [state, setState] = useState<'still' | 'speaking' | 'paused'>('still');
  const [slow, setSlow] = useState(false);
  const [saying, setSaying] = useState('');
  const [trouble, setTrouble] = useState('');
  // Which run is current: a stopped one's late events are ignored.
  const run = useRef(0);
  const at = useRef(0);
  const me = useRef<Speaker>({ hush: () => { run.current += 1; at.current = 0; setState('still'); setSaying(''); } });

  useEffect(() => {
    setHere('speechSynthesis' in window && canTrustVoices(navigator.userAgent, navigator.maxTouchPoints));
    try { setSlow(localStorage.getItem(SLOW) === '1'); } catch { /* starts at the usual speed */ }
    const mine = me.current;
    return () => { if (speaker === mine) { speaker = null; mine.hush(); speechSynthesis.cancel(); } };
  }, []);

  const stop = () => { me.current.hush(); speechSynthesis.cancel(); speaker = null; };

  const speak = async (slowly: boolean) => {
    if (speaker && speaker !== me.current) speaker.hush();
    speaker = me.current;
    setTrouble('');
    run.current += 1;
    const turn = run.current;
    speechSynthesis.cancel();
    setState('speaking');
    const language = languageOf(`${title} ${body}`);
    const voice = voiceFor(await voices(), language);
    if (run.current !== turn) return;
    if (!voice) {
      stop();
      setTrouble(language === 'fil'
        ? 'This device has no Filipino voice of its own yet. You can add one in its settings, under text to speech.'
        : 'This device has no voice of its own to read this. You can add one in its settings, under text to speech.');
      return;
    }
    const pieces = piecesOf(title, body);
    const next = () => {
      if (run.current !== turn) return;
      if (at.current >= pieces.length) { stop(); return; }
      const u = new SpeechSynthesisUtterance(pieces[at.current]);
      u.voice = voice;
      u.lang = voice.lang;
      u.rate = slowly ? 0.75 : 1;
      setSaying(pieces[at.current]);
      u.onend = () => { if (run.current === turn) { at.current += 1; next(); } };
      u.onerror = () => { if (run.current === turn) { stop(); setTrouble('This device stopped reading. Press Listen to try again.'); } };
      speechSynthesis.speak(u);
    };
    next();
  };

  // Paused by stopping and keeping the place: a phone's own pause often forgets it.
  const pause = () => { run.current += 1; setState('paused'); speechSynthesis.cancel(); };
  const pace = () => {
    const now = !slow;
    setSlow(now);
    try { localStorage.setItem(SLOW, now ? '1' : '0'); } catch { /* this visit only */ }
    if (state === 'speaking') void speak(now);
  };

  if (!here) return null;
  const pill = 'tap-sm rounded-full px-4 text-sm font-semibold ring-1 ring-black/10 bg-white text-navy';
  return (
    <div data-listen={state} className={state === 'still' && !trouble ? 'inline-block' : 'w-full'}>
      <div className="flex flex-wrap items-center gap-2">
        {state === 'speaking'
          ? <button type="button" className={pill} onClick={pause}>Pause</button>
          : (
            <button type="button" className={pill} aria-label={`${state === 'paused' ? 'Go on listening to' : 'Listen to'} “${title}”`} onClick={() => void speak(slow)}>
              {state === 'paused' ? 'Go on' : 'Listen'}
            </button>
          )}
        {state !== 'still' && <button type="button" className={pill} onClick={stop}>Stop</button>}
        {state !== 'still' && <button type="button" className={pill} aria-pressed={slow} onClick={pace}>{slow ? 'Usual speed' : 'Slower'}</button>}
      </div>
      {saying && <p aria-hidden className="mt-2 rounded-xl bg-blue-50 p-3 text-base font-semibold text-blue-900">{saying}</p>}
      {trouble && <p role="status" className="mt-2 text-sm text-gray-600">{trouble}</p>}
    </div>
  );
}
