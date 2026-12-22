// Motion that answers what somebody just played: a small note leaves a right
// key or a bell, and stars throw a handful when a piece is done.
//
// ---------------------------------------------------------------------------
// WHY SO LITTLE OF IT (docs/MUSIC-RESEARCH.md, "Why things move"). Motion that
// answers a success makes people want to go on; the same motion turned up
// loud made them feel less able. So:
//
//   it answers the player   a wrong key throws nothing, and nothing falls
//   it is short             under half a second, a last handful a little longer
//   it stays off the music  a note rises over the keys, never over the page
//   it cannot be in the way nothing it draws can be pressed or is read out,
//                           and nothing already on the screen changes place
//
// Somebody who has asked their device for less movement gets none of it.
// ---------------------------------------------------------------------------
//
// Kept out of lib/motion.ts so that no other page has to carry it.

import { play, prefersLessMotion } from '@/lib/motion';

const SHAPES = ['♪', '♫', '♩'] as const;
/** No more than this in the air at once, on the slowest phone. */
const MOST = 40;
let flying = 0;

function fly(home: HTMLElement, x: number, y: number, colour: string, dx: number, dy: number, ms: number, size: number) {
  if (flying >= MOST) return;
  const note = document.createElement('span');
  note.textContent = SHAPES[Math.floor(Math.random() * SHAPES.length)];
  note.setAttribute('aria-hidden', 'true');
  note.className = 'music-spark';
  note.style.left = `${x}px`;
  note.style.top = `${y}px`;
  note.style.backgroundColor = colour;
  note.style.fontSize = `${size}px`;
  home.append(note);
  flying += 1;
  const turn = (Math.random() - 0.5) * 50;
  const gone = () => { if (note.isConnected) note.remove(); };
  const ride = play(
    note,
    [
      { opacity: 1, transform: 'translate(-50%, -50%) scale(0.3)' },
      { opacity: 1, transform: `translate(calc(-50% + ${dx * 0.6}px), calc(-50% + ${dy * 0.7}px)) scale(1.15) rotate(${turn}deg)`, offset: 0.5 },
      { opacity: 0, transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(0.9) rotate(${turn * 1.5}deg)` },
    ],
    { id: 'spark', duration: ms, easing: 'cubic-bezier(0.2, 0.8, 0.4, 1)' },
  );
  const done = () => { flying -= 1; gone(); };
  if (ride) ride.finished.then(done, done); else done();
}

const canFly = (el: HTMLElement | null): el is HTMLElement => !!el && !prefersLessMotion();

/** One note rises from the thing that was played, inside `home` (which must be positioned). */
export function noteRises(home: HTMLElement | null, from: Element, colour: string): void {
  if (!canFly(home)) return;
  const h = home.getBoundingClientRect();
  const f = from.getBoundingClientRect();
  const x = f.left - h.left + f.width / 2;
  if (x < 0 || x > h.width) return;
  const y = f.top - h.top + f.height * 0.55;
  // Never above the top of its home: over the keys, not over the music.
  fly(home, x, y, colour, (Math.random() - 0.5) * 24, -Math.min(70, Math.max(0, y - 14)), 420, 24);
}

/** A handful, for the stars at the end: more for more stars, none for none. */
export function handful(home: HTMLElement | null, stars: number, colours: readonly string[]): void {
  if (!canFly(home) || stars < 1) return;
  const { width } = home.getBoundingClientRect();
  for (let i = 0; i < stars * 8; i += 1) {
    const angle = Math.PI * (1.08 + 0.84 * Math.random());
    const far = 70 + Math.random() * Math.min(170, width / 3);
    fly(home, width / 2, 34, colours[i % colours.length], Math.cos(angle) * far * 1.5, Math.sin(angle) * far, 700 + Math.random() * 300, 16 + Math.random() * 12);
  }
}

/** Pictures land one after another. Only the pictures: what is pressed stays put. */
export function dealIn(home: HTMLElement | null): void {
  if (!canFly(home)) return;
  home.querySelectorAll('button svg').forEach((svg, i) => {
    play(
      svg,
      [{ transform: 'translateY(-14px) scale(0.6)' }, { transform: 'translateY(2px) scale(1.08)', offset: 0.65 }, { transform: 'none' }],
      { id: 'deal-in', duration: 280 + i * 45, easing: 'ease-out' },
    );
  });
}

/** A press answered at once: the picture hops. */
export function hop(from: Element | null | undefined): void {
  if (!from) return;
  play(
    from,
    [{ transform: 'none' }, { transform: 'translateY(-12px) scale(1.1, 0.95) rotate(-6deg)', offset: 0.4 }, { transform: 'translateY(2px) scale(0.96, 1.04)', offset: 0.75 }, { transform: 'none' }],
    { id: 'hop', duration: 340, easing: 'ease-out' },
  );
}
