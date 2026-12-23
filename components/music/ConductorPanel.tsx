'use client';

// The Conductor folder: a metronome that beats the way a conductor does.
//
// The clicks come from lib/music/metronome.ts, on the audio clock. The baton
// is drawn from the same clock every frame: a dot that falls into each beat
// of the pattern (2, 3, 4 or 6) and springs out of it, along the curves a real
// hand makes, or along straight lines if those are chosen, so the choir can watch
// the beat as well as hear it. It can also run silent, the baton alone, for a
// conductor following it during a service.
//
// The dot is moved by setting its position directly each frame rather than
// through React state, so the page does not re-render sixty times a second;
// only the beat number does, once a beat.

import { useEffect, useRef, useState } from 'react';
import { Card } from '@/components/ui';
import { useMetronome } from '@/lib/music/metronome';
import { METERS, PATTERNS, TEMPO_MAX, TEMPO_MIN, batonAt, defaultAccents, handPath, tap, tempoName, type HandWay, type Meter } from '@/lib/music/beat';
import { AdvancedToggle, useAdvanced } from '@/components/music/Advanced';
import type { ConductSet } from '@/components/music/PieceExplained';
import { ConductorAdvanced } from '@/components/music/ConductorAdvanced';
import { prefersLessMotion } from '@/lib/motion';

const METER_LABEL: Record<Meter, string> = { 2: '2/4', 3: '3/4', 4: '4/4', 6: '6/8' };

export function ConductorPanel({ preset }: { preset?: ConductSet | null } = {}) {
  const metronome = useMetronome();
  // Opened from a piece's "Conduct this piece": its time and tempo, once.
  const [setFor, setSetFor] = useState<ConductSet | null>(null);
  useEffect(() => {
    if (!preset) return;
    metronome.setMeter(preset.meter);
    metronome.setBpm(preset.bpm);
    setSetFor(preset);
    // Once per piece handed over; the metronome's setters are stable enough here.
  }, [preset]);
  const { running, bpm, meter, setBpm, setMeter, sound, setSound, now } = metronome;
  const hand = useRef<SVGCircleElement>(null);
  const taps = useRef<number[]>([]);
  const [beat, setBeat] = useState<number | null>(null);
  const [way, setWay] = useHandWay();
  const [advanced, keepAdvanced] = useAdvanced('conductor');
  // Turning Advanced off puts the metronome back exactly as it was.
  const setAdvanced = (on: boolean) => {
    keepAdvanced(on);
    if (!on) {
      metronome.setSubdivision(1);
      metronome.setAccents(defaultAccents(meter));
      metronome.setCountIn(false);
      metronome.setTrainer(null);
    }
  };
  const silentBeat = (i: number) => advanced && metronome.accents[i] === 'silent';

  // The baton, every frame while running.
  useEffect(() => {
    if (!running) { setBeat(null); return; }
    // Under reduced motion the dot steps from beat to beat instead of flying.
    const still = prefersLessMotion();
    let frame = 0;
    let shown = -1;
    const draw = () => {
      const at = now();
      if (at) {
        const [x, y] = batonAt(meter, at.beat, still ? 0 : at.phase, way);
        hand.current?.setAttribute('cx', x.toFixed(2));
        hand.current?.setAttribute('cy', y.toFixed(2));
        if (at.beat !== shown) { shown = at.beat; setBeat(at.beat); }
      }
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [running, meter, now, way]);

  // The screen stays on while the baton is moving: a conductor's phone going
  // dark mid-hymn is the failure this prevents. Released when it stops.
  useEffect(() => {
    if (!running) return;
    type Lock = { release: () => Promise<void> };
    const nav = navigator as Navigator & { wakeLock?: { request: (kind: 'screen') => Promise<Lock> } };
    let lock: Lock | null = null;
    let gone = false;
    nav.wakeLock?.request('screen')
      .then((l) => { if (gone) void l.release().catch(() => {}); else lock = l; })
      .catch(() => { /* not offered here; the baton still works */ });
    return () => { gone = true; void lock?.release().catch(() => {}); };
  }, [running]);

  const onTap = () => {
    const next = tap(taps.current, performance.now());
    taps.current = next.taps;
    if (next.bpm) setBpm(next.bpm);
  };

  const points = PATTERNS[meter];
  const [restX, restY] = points[0];

  return (
    <div className="space-y-5" data-music-conductor>
      <section className="stage podium p-4">
        <h2 className="sr-only">Conductor</h2>
          <div className="podium-shape">
          <svg
            viewBox="0 0 100 100"
            className="podium-path"
            role="img"
            aria-label={`${METER_LABEL[meter]} beat pattern${beat !== null ? `, beat ${beat + 1}` : ''}`}
            data-baton
          >
            {/* The pattern's path, faint, so the shape is there before it moves. */}
            {handPath(meter, way).map((d, i) => (
              <path key={i} d={d} fill="none" stroke="currentColor" strokeLinecap="round" opacity={beat === i ? 0.95 : 0.45} strokeWidth={beat === i ? 2 : 1.4} strokeDasharray={way === 'straight' ? '2 3' : undefined} data-hand-path={way} />
            ))}
            {points.map(([x, y], i) => (
              <g key={i}>
                <circle cx={x} cy={y} r={beat === i ? 9 : 7} className="podium-beat" data-lit={beat === i ? '' : undefined} opacity={silentBeat(i) ? 0.4 : 1} />
                <text
                  x={x}
                  y={y + 2.5}
                  textAnchor="middle"
                  fontSize="7"
                  fontWeight="700"
                  fill="var(--deep)"
                >
                  {i + 1}
                </text>
              </g>
            ))}
            {/* The dot is the tip of the baton. */}
            <circle ref={hand} cx={restX} cy={restY} r="4" fill="#ffffff" opacity={running ? 1 : 0} data-baton-hand />
          </svg>
            <div className="chips" role="group" aria-label="How the hand moves">
              <button type="button" className="chip" onClick={() => setWay('hand')} aria-pressed={way === 'hand'}>Hand</button>
              <button type="button" className="chip" onClick={() => setWay('straight')} aria-pressed={way === 'straight'}>Straight</button>
            </div>
          </div>

        <div className="podium-desk">
          {setFor && (
            <p className="text-sm font-semibold" data-conductor-preset>
              Set for {setFor.title}: {setFor.meter} beats at {setFor.bpm} a minute.
            </p>
          )}
          <div className="flex items-center justify-center gap-4">
            <button type="button" className="chip podium-step" onClick={() => setBpm(bpm - 1)} disabled={bpm <= TEMPO_MIN} aria-label="One beat a minute slower">−</button>
            <div className="min-w-28 text-center">
              <p className="text-6xl font-extrabold leading-none tabular-nums" data-tempo>{bpm}</p>
              <p className="mt-1 text-sm font-semibold"><span className="sr-only">beats a minute, </span>{tempoName(bpm)}</p>
            </div>
            <button type="button" className="chip podium-step" onClick={() => setBpm(bpm + 1)} disabled={bpm >= TEMPO_MAX} aria-label="One beat a minute faster">+</button>
          </div>
          <label className="block">
            <span className="sr-only">Tempo</span>
            <input
              id="conductor-tempo"
              type="range"
              min={TEMPO_MIN}
              max={TEMPO_MAX}
              value={bpm}
              onChange={(e) => setBpm(Number(e.target.value))}
              className="w-full accent-[color:var(--sun)]"
            />
          </label>
          <div className="grid grid-cols-2 gap-3">
            {running
              ? <button type="button" className="music-go min-h-14 text-lg font-extrabold" onClick={metronome.stop}>■ Stop</button>
              : <button type="button" className="music-go min-h-14 text-lg font-extrabold" onClick={() => { metronome.start(); }}>▶ Start</button>}
            <button type="button" className="music-go podium-tap min-h-14 text-base font-extrabold" onClick={onTap}>Tap the beat</button>
          </div>
          <div className="chips" role="group" aria-label="Time signature">
            {METERS.map((m) => (
              <button key={m} type="button" className="chip" onClick={() => setMeter(m)} aria-pressed={meter === m}>{METER_LABEL[m]}</button>
            ))}
          </div>
          <label className="mt-3 flex items-start gap-3">
            <input
              id="conductor-sound"
              type="checkbox"
              checked={sound}
              onChange={(e) => setSound(e.target.checked)}
              className="mt-0.5 h-5 w-5 shrink-0 accent-[color:var(--sun)]"
            />
            <span>
              <span className="block font-semibold">Sound the clicks</span>
              <span className="block text-sm opacity-80">Off, the baton keeps time in silence, for following during a service.</span>
            </span>
          </label>
        </div>
      </section>

      <Card className="p-5">
        <AdvancedToggle
          folder="conductor"
          on={advanced}
          onChange={setAdvanced}
          what="Clicks between beats, loud or silent beats, a count-in, a speed trainer, and saved tempos for your hymns."
        />
      </Card>
      {advanced && <ConductorAdvanced metronome={metronome} />}
    </div>
  );
}

/** Curves like a hand's, or straight lines: remembered on this phone. */
function useHandWay(): [HandWay, (way: HandWay) => void] {
  const [way, setWay] = useState<HandWay>('hand');
  useEffect(() => { try { if (localStorage.getItem('beacon:conductor-hand') === 'straight') setWay('straight'); } catch { /* a convenience only */ } }, []);
  return [way, (next) => { setWay(next); try { localStorage.setItem('beacon:conductor-hand', next); } catch { /* a convenience only */ } }];
}
