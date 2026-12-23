'use client';

// The Band, at the top of Play: tap a player and they join in; ring the bells,
// and the tune you ring comes round again until you rub it out. Nothing here
// can sound wrong (lib/music/band.ts), and nothing is scored.
//
// The band and its bells share the Play folder's one audio clock.

import { useCallback, useEffect, useRef, useState } from 'react';
import { bell as ringBell, drum, note, schedule } from '@/lib/music/audio';
import { BAND_STEPS, BELLS, PLAYERS, PLAYER_NAME, STYLES, bandAt, bellsOf, cleanBand, withRing, type Player, type Ring } from '@/lib/music/band';
import { playable } from '@/lib/music/computer-keys';
import { hop, noteRises } from '@/lib/music/sparks';
import { NOTE_COLOUR, midiName, midiToHz } from '@/lib/music/notes';

const KEPT = 'beacon:music-band';
const LEVEL: Record<Player, number> = { drum: 0.75, shaker: 0.5, bass: 0.9, organ: 0.32 };
const INK = 'var(--deep)';
const TILE: Record<Player, string> = { drum: 'var(--coral)', shaker: 'var(--lemon)', bass: 'var(--mint)', organ: 'var(--sky)' };

const PICTURE: Record<Player, React.ReactNode> = {
  drum: <><path d="M8 25v17c0 6 11 11 24 11s24-5 24-11V25z" fill={INK} /><path d="m10 32 11 19 11-16 11 16 11-19" fill="none" stroke="#ffffff" strokeWidth="3" strokeLinejoin="round" /><ellipse cx="32" cy="25" rx="24" ry="10" fill="#ffffff" stroke={INK} strokeWidth="4" /><g className="sticks" stroke={INK} strokeWidth="5" strokeLinecap="round"><path d="M27 21 13 4M37 21 51 4" /></g></>,
  shaker: <g className="shakes"><path d="m24 28-9 26M42 26l9 26" stroke={INK} strokeWidth="7" strokeLinecap="round" /><ellipse cx="27" cy="18" rx="11" ry="14" fill="#ffffff" stroke={INK} strokeWidth="4" transform="rotate(16 27 18)" /><ellipse cx="41" cy="17" rx="11" ry="14" fill="#ff7a66" stroke={INK} strokeWidth="4" transform="rotate(-16 41 17)" /></g>,
  bass: <g className="sways"><path d="M32 5v26" stroke={INK} strokeWidth="6" strokeLinecap="round" /><path d="M32 22c-10 0-12 6-9 11-9 4-9 23 9 23s18-19 9-23c3-5 1-11-9-11z" fill="#ffffff" stroke={INK} strokeWidth="4" strokeLinejoin="round" /><circle cx="32" cy="39" r="4" fill={INK} /><path d="M26 48h12" stroke="#ff7a66" strokeWidth="4" strokeLinecap="round" /></g>,
  organ: <><g className="pipes">{[22, 13, 6, 13, 22].map((top, i) => <rect key={i} x={7 + i * 10.4} y={top} width="8" height={42 - top} rx="4" fill="#ffffff" />)}</g><rect x="4" y="36" width="56" height="20" rx="6" fill={INK} /><path d="M12 46h40" stroke="var(--lemon)" strokeWidth="5" strokeDasharray="5 4" /></>,
};

export interface BandClock {
  get: () => AudioContext | null;
  busy: (who: 'keys' | 'beat' | 'band', on: boolean) => void;
  idle: () => void;
  epoch: number;
}

export function Band({ clock }: { clock: BandClock }) {
  const [styleId, setStyleId] = useState(STYLES[0].id);
  const [on, setOn] = useState<Player[]>([]);
  const [tune, setTune] = useState<Ring[]>([]);
  const [playing, setPlaying] = useState(false);
  const [said, setSaid] = useState('');
  const style = STYLES.find((s) => s.id === styleId)!;
  const bells = bellsOf(style);
  const each = 60 / style.bpm / 4;

  // What the sound reads as it goes, so a change is heard at the next step.
  const live = useRef({ on, tune, style, bells });
  live.current = { on, tune, style, bells };
  /** The step each fresh ring may first come round on: it has just been heard. */
  const fresh = useRef(new Map<string, number>());
  const run = useRef<{ startAt: number; ctx: AudioContext; halt: () => void } | null>(null);
  const bellEls = useRef<(HTMLButtonElement | null)[]>([]);
  const head = useRef<SVGPathElement>(null);

  useEffect(() => {
    try {
      const kept = cleanBand(JSON.parse(localStorage.getItem(KEPT) ?? 'null'));
      setStyleId(kept.style); setTune(kept.tune);
    } catch { /* begin afresh */ }
  }, []);
  const keep = (style: string, tune: Ring[]) => { try { localStorage.setItem(KEPT, JSON.stringify({ style, tune })); } catch { /* not kept */ } };

  const swing = useCallback((i: number) => {
    const el = bellEls.current[i];
    if (!el) return;
    // Taken off and put on again, so a bell rung twice swings twice.
    el.removeAttribute('data-rung');
    void el.offsetWidth;
    el.setAttribute('data-rung', '');
    noteRises(el.parentElement, el, el.style.getPropertyValue('--note'));
  }, []);

  const stop = useCallback(() => {
    if (!run.current) return;
    run.current.halt();
    run.current = null;
    clock.busy('band', false);
    setPlaying(false);
  }, [clock]);

  const start = useCallback(() => {
    run.current?.halt();
    const ctx = clock.get();
    if (!ctx) { setSaid('This browser cannot play sound here.'); return; }
    clock.busy('band', true);
    fresh.current.clear();
    const { style } = live.current;
    const each = 60 / style.bpm / 4;
    const startAt = ctx.currentTime + 0.1;
    const out = ctx.createGain();
    out.gain.value = 0.8;
    out.connect(ctx.destination);
    const shows = new Set<number>();
    let step = 0;
    const wake = schedule(ctx, (until) => {
      for (; startAt + step * each < until; step++) {
        const at = Math.max(ctx.currentTime, startAt + step * each);
        const { on, tune, style, bells } = live.current;
        for (const s of bandAt(style, step % BAND_STEPS)) {
          if (!on.includes(s.player)) continue;
          if (s.kind !== 'notes') drum(ctx, out, s.kind, at, LEVEL[s.player]);
          else for (const m of s.midis) note(ctx, out, midiToHz(m), at, s.steps * each * 0.95, LEVEL[s.player], s.player === 'bass' ? 'piano' : 'organ');
        }
        for (const r of tune) {
          if (r.step !== step % BAND_STEPS || (fresh.current.get(`${r.step}:${r.bell}`) ?? 0) > step) continue;
          ringBell(ctx, out, midiToHz(bells[r.bell]), at, 0.7);
          const id = window.setTimeout(() => { shows.delete(id); swing(r.bell); }, (at - ctx.currentTime) * 1000);
          shows.add(id);
        }
      }
    });
    run.current = { startAt, ctx, halt: () => { wake(); shows.forEach((id) => window.clearTimeout(id)); out.disconnect(); } };
    setPlaying(true);
  }, [clock, swing]);

  // The folder's clock closed (the phone locked, or it was left): the band stops.
  const epoch = useRef(clock.epoch);
  useEffect(() => { if (epoch.current !== clock.epoch) { epoch.current = clock.epoch; run.current?.halt(); run.current = null; setPlaying(false); } }, [clock.epoch]);
  useEffect(() => () => { run.current?.halt(); run.current = null; }, []);

  // The line that crosses your tune.
  useEffect(() => {
    if (!playing) return;
    let id = 0;
    const draw = () => {
      const r = run.current;
      if (r && head.current) head.current.setAttribute('transform', `translate(${(Math.max(0, (r.ctx.currentTime - r.startAt) / each) % BAND_STEPS).toFixed(2)} 0)`);
      id = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(id);
  }, [playing, each]);

  const player = (p: Player) => {
    const next = on.includes(p) ? on.filter((x) => x !== p) : [...on, p];
    live.current.on = next;
    setOn(next);
    setSaid(`${PLAYER_NAME[p]} ${on.includes(p) ? 'rests' : 'joins in'}.`);
    if (!run.current && next.length > on.length) start();
  };
  const everybody = () => {
    if (playing) { stop(); return; }
    if (!on.length) { live.current.on = [...PLAYERS]; setOn([...PLAYERS]); }
    start();
  };
  const ring = (i: number) => {
    const ctx = clock.get();
    if (!ctx) return;
    ringBell(ctx, ctx.destination, midiToHz(live.current.bells[i]), ctx.currentTime, 0.8);
    swing(i);
    const r = run.current;
    if (!r) { clock.idle(); return; }
    const nearest = Math.max(0, Math.round((ctx.currentTime - r.startAt) / each));
    const step = nearest % BAND_STEPS;
    fresh.current.set(`${step}:${i}`, nearest + 1);
    const next = withRing(live.current.tune, { step, bell: i });
    live.current.tune = next;
    setTune(next);
    keep(styleId, next);
  };
  const choose = (id: string) => {
    const was = run.current;
    live.current.style = STYLES.find((s) => s.id === id)!;
    setStyleId(id);
    keep(id, tune);
    if (was) start();
  };
  const rubOut = () => { live.current.tune = []; setTune([]); keep(styleId, []); setSaid('Your tune is rubbed out.'); };

  // 1 to 0 ring the bells from a computer's keyboard; the letters stay the piano's.
  const ringing = useRef(ring);
  ringing.current = ring;
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const n = /^Digit(\d)$/.exec(e.code);
      if (n && playable(e) && !e.shiftKey) ringing.current((Number(n[1]) + 9) % 10);
    };
    window.addEventListener('keydown', down);
    return () => window.removeEventListener('keydown', down);
  }, []);

  // A finger drawn along the bells rings each one it crosses.
  const under = useRef(-1);
  const touch = (e: React.PointerEvent, first: boolean) => {
    if (!first && !e.buttons) { under.current = -1; return; }
    const el = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>('[data-bell]');
    const i = el ? Number(el.dataset.bell) : -1;
    if (i >= 0 && (first || i !== under.current)) {
      // A quick finger can pass a bell between two readings: ring those too.
      const from = first ? -1 : under.current;
      const top = (n: number) => bellEls.current[n]?.offsetTop;
      if (from >= 0 && top(from) === top(i)) for (let n = from + Math.sign(i - from); n !== i; n += Math.sign(i - from)) ring(n);
      ring(i);
    }
    under.current = i;
  };

  return (
    <section className="band" aria-labelledby="band-name" data-music-band={playing ? 'playing' : ''}>
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 pt-5">
        <div className="min-w-0">
          <h2 id="band-name" className="text-2xl font-extrabold">The band</h2>
          <p className="text-sm">Tap a player to bring them in, then ring the bells. Every bell fits.</p>
        </div>
        <button type="button" className="music-go tap px-5 text-base font-extrabold" onClick={everybody} data-band-start>{playing ? '■ Stop' : '▶ Start the band'}</button>
      </div>
      <p className="sr-only" role="status">{said}</p>

      <div className="mt-3 flex flex-wrap gap-2 px-4" role="group" aria-label="The kind of music">
        {STYLES.map((s) => (
          <button key={s.id} type="button" className={`tap-sm rounded-full px-4 text-sm font-bold ${s.id === styleId ? 'bg-[#ffffff] text-[color:var(--deep)]' : 'bg-[color:var(--ink-2)]'}`} aria-pressed={s.id === styleId} onClick={() => choose(s.id)} data-band-style={s.id}>{s.id === styleId ? '✓ ' : ''}{s.name}</button>
        ))}
      </div>

      <div className="band-players mt-4 px-3" style={{ ['--beat' as string]: `${(each * 8).toFixed(3)}s` }}>
        {PLAYERS.map((p) => (
          <button key={p} type="button" className="music-thing band-player" style={{ ['--tile' as string]: TILE[p] }} aria-pressed={on.includes(p)} data-moves={on.includes(p) && playing ? '' : undefined} onClick={(e) => { hop(e.currentTarget.querySelector('svg')); player(p); }} data-player={p}>
            <svg viewBox="0 0 64 58" aria-hidden>{PICTURE[p]}</svg>
            <span>{PLAYER_NAME[p]}</span>
            <small aria-hidden>{on.includes(p) ? 'plays' : 'rests'}</small>
          </button>
        ))}
      </div>

        <div
          className="bells"
          role="group"
          aria-label="Bells"
          onPointerDown={(e) => { (e.target as Element).releasePointerCapture?.(e.pointerId); touch(e, true); }}
          onPointerMove={(e) => touch(e, false)}
          onPointerUp={() => { under.current = -1; }}
        >
          {bells.map((m, i) => (
            <button key={i} ref={(el) => { bellEls.current[i] = el; }} type="button" className="bell" aria-label={`Bell ${midiName(m)}`} data-bell={i} onClick={(e) => { if (e.detail === 0) ring(i); }} style={{ ['--size' as string]: 1 - i * 0.035, ['--note' as string]: NOTE_COLOUR[m % 12] }}>
              <svg viewBox="0 0 40 56" aria-hidden>
                <rect x="15" y="1" width="10" height="20" rx="5" fill="#ffffff" />
                <circle cx="20" cy="48" r="5" fill="#ffffff" />
                <path d="M20 15c-10 0-10 9-11 17-1 6-3 8-6 11-1 2 0 4 2 4h30c2 0 3-2 2-4-3-3-5-5-6-11-1-8-1-17-11-17z" fill="var(--note)" />
                <path d="M15 23c-1 5-1 9-3 14" stroke="#ffffff" strokeOpacity="0.8" strokeWidth="3" fill="none" strokeLinecap="round" />
              </svg>
              <span>{midiName(m).replace(/\d/, '')}</span>
            </button>
          ))}
        </div>

      <div className="px-4 pb-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-bold" data-band-tune={tune.length}>{tune.length ? 'Your tune comes round again. Add to it.' : playing ? 'Ring a bell: it comes round again.' : 'Start the band, and what you ring comes round again.'}</p>
          {tune.length > 0 && <button type="button" className="tap-sm rounded-full px-3 text-sm font-bold underline underline-offset-4" onClick={rubOut}>Rub out my tune</button>}
        </div>
        <svg viewBox={`0 0 ${BAND_STEPS} 12`} className="band-page mt-2 block w-full" preserveAspectRatio="none" role="img" aria-label={`Your tune: ${tune.length} ${tune.length === 1 ? 'note' : 'notes'} in four bars`}>
          {[16, 32, 48].map((x) => <path key={x} d={`M${x} 0v12`} stroke="#d5dbea" strokeWidth="1" vectorEffect="non-scaling-stroke" />)}
          {tune.map((r) => <rect key={`${r.step}:${r.bell}`} x={r.step + 0.05} y={BELLS - r.bell + 0.1} width={1.6} height={0.9} rx={0.3} fill={NOTE_COLOUR[bells[r.bell] % 12]} stroke={INK} strokeWidth={1.5} vectorEffect="non-scaling-stroke" />)}
          {playing && <path ref={head} d="M0 0v12" stroke="var(--deep)" strokeWidth="3" vectorEffect="non-scaling-stroke" />}
        </svg>
        <p className="mt-2 text-xs">Only where you rang each bell is kept, on this phone. No sound is recorded.</p>
      </div>
    </section>
  );
}
