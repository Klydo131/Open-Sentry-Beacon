// A sheet of paper being turned over, drawn on a canvas.
//
// ---------------------------------------------------------------------------
// WHAT PAPER DOES. Held by the spine and pulled by an edge, a sheet lifts, rolls
// over a soft bend and lies down on the other side. The bend is a cylinder: the
// paper before it is flat, the paper on it goes round, and the paper past it is
// flat again, upside down. So for a point `s` past the line where the sheet
// leaves the page, with a bend of radius `r`:
//
//   s <= 0         it has not lifted: it stays at s
//   0 < s < πr     it is on the bend: it is seen at r·sin(s / r)
//   s >= πr        it is lying back over: it is seen at πr − s
//
// Everything here follows from that and from one more fact, that PAPER DOES NOT
// STRETCH: the point being held can never be farther from either end of the
// spine than it is on the flat page (`reach`), so the page cannot be torn out.
//
// No library, and no 3-D: the bend is a dozen narrow strips of the page's own
// picture. docs/STUDY-RESEARCH.md has the reading behind it.
//
// THE NUMBERS are in the page's own pixels, with the spine at x = 0 and the page
// from x = 0 to `w`. Turned over, it lies from −w to 0.
// ---------------------------------------------------------------------------

export interface Point { x: number; y: number }

/** Where a held point may really be: no farther from the spine than the paper allows. */
export function reach(w: number, h: number, holdY: number, to: Point): Point {
  let { x, y } = to;
  // Two ends of the spine, so a few rounds of pulling it inside both circles.
  for (let i = 0; i < 4; i += 1) {
    for (const end of [0, h]) {
      const far = Math.hypot(w, holdY - end);
      const now = Math.hypot(x, y - end);
      if (now > far) { x *= far / now; y = end + ((y - end) * far) / now; }
    }
  }
  return { x, y };
}

export interface Bend {
  /** Which way the sheet is being lifted from: a unit vector towards the held edge. */
  ux: number; uy: number;
  /** A point on the line where the sheet leaves the page. */
  lx: number; ly: number;
  r: number;
}

/** The bend that puts the point held at (w, holdY) where `at` is. Null when it is lying flat. */
export function bendFor(w: number, h: number, holdY: number, at: Point): Bend | null {
  const dx = w - at.x;
  const dy = holdY - at.y;
  const pulled = Math.hypot(dx, dy);
  if (pulled < 1) return null;
  const ux = dx / pulled;
  const uy = dy / pulled;
  // The line may not cross the spine: a page does not lift out of its binding.
  const room = Math.min(w * ux + holdY * uy, w * ux + (holdY - h) * uy);
  const r = Math.max(0, Math.min(w * 0.11, pulled / Math.PI, (2 * room - pulled) / Math.PI));
  const back = (pulled + Math.PI * r) / 2;
  return { ux, uy, lx: w - back * ux, ly: holdY - back * uy, r };
}

/** Where a point `s` past the line is seen, measured from the line. */
export function seenAt(s: number, r: number): number {
  if (s <= 0) return s;
  if (s >= Math.PI * r) return Math.PI * r - s;
  return r * Math.sin(s / r);
}

/** A page's picture. Null is a page that is not there, or not drawn yet. */
export type Picture = CanvasImageSource | null;

const PAPER = '#fbfaf5';

function face(ctx: CanvasRenderingContext2D, picture: Picture, w: number, h: number) {
  if (picture) ctx.drawImage(picture, 0, 0, w, h);
  else { ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, w, h); }
}

/**
 * Draw the sheet. `front` is the page being left, `back` what is printed behind
 * it; without a `back` (one page at a time) the other side is bare paper with
 * the print just showing through, as it does.
 */
export function drawSheet(
  ctx: CanvasRenderingContext2D, w: number, h: number, bend: Bend, front: Picture, back: Picture,
) {
  const { ux, uy, lx, ly, r } = bend;
  const turn = Math.atan2(uy, ux);
  const long = w + h + 40;
  const over = Math.PI * r;
  const past = (x: number, y: number) => (x - lx) * ux + (y - ly) * uy;
  const most = Math.max(past(0, 0), past(w, 0), past(0, h), past(w, h));

  /** Draw the part of the sheet from s0 to s1, seen from x0 to x1. */
  const strip = (s0: number, s1: number, x0: number, x1: number, behind: boolean, dark: number) => {
    const a = (x1 - x0) / (s1 - s0);
    if (Math.abs(a) < 0.002) return;
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(turn);
    ctx.translate(x0 - a * s0, 0);
    ctx.scale(a, 1);
    // Half a pixel wider than it is, so no light shows between two strips.
    const lap = Math.min(0.6 / Math.abs(a), s1 - s0);
    ctx.beginPath();
    ctx.rect(s0 - (s0 > 0 ? lap : 0), -long, s1 - s0 + lap * (s0 > 0 ? 2 : 1), long * 2);
    ctx.clip();
    ctx.rotate(-turn);
    ctx.translate(-lx, -ly);
    if (!behind) face(ctx, front, w, h);
    else if (back) {
      ctx.save();
      ctx.translate(w, 0);
      ctx.scale(-1, 1);
      face(ctx, back, w, h);
      ctx.restore();
    } else {
      ctx.fillStyle = PAPER;
      ctx.fillRect(0, 0, w, h);
      if (front) { ctx.globalAlpha = 0.07; face(ctx, front, w, h); ctx.globalAlpha = 1; }
    }
    if (dark > 0.004) { ctx.fillStyle = `rgba(28,22,14,${dark.toFixed(3)})`; ctx.fillRect(0, 0, w, h); }
    ctx.restore();
  };

  // What has not lifted, and the shade under the part that has.
  strip(-long * 2, 0, -long * 2, 0, false, 0);
  if (r > 0) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, w, h);
    ctx.clip();
    ctx.translate(lx, ly);
    ctx.rotate(turn);
    const wide = r * 2.2 + 14;
    const shade = ctx.createLinearGradient(0, 0, wide, 0);
    shade.addColorStop(0, 'rgba(28,22,14,0.34)');
    shade.addColorStop(Math.min(0.9, r / wide), 'rgba(28,22,14,0.24)');
    shade.addColorStop(1, 'rgba(28,22,14,0)');
    ctx.fillStyle = shade;
    ctx.fillRect(0, -long, wide, long * 2);
    ctx.restore();
  }

  // The front going up the bend, in sight wherever the sheet ends before it comes back over.
  const parts = Math.max(4, Math.min(12, Math.ceil(r / 4)));
  if (r > 0) {
    for (let i = 0; i < parts; i += 1) {
      const t0 = (i / parts) * (Math.PI / 2);
      const t1 = ((i + 1) / parts) * (Math.PI / 2);
      if (t0 * r > most) break;
      strip(t0 * r, t1 * r, r * Math.sin(t0), r * Math.sin(t1), false, 0.3 * (1 - Math.cos((t0 + t1) / 2)));
    }
  }

  // The loose end's own shadow on what it is above.
  if (most > over) {
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(turn);
    ctx.translate(over, 0);
    ctx.scale(-1, 1);
    ctx.beginPath();
    ctx.rect(over, -long, long * 2, long * 2);
    ctx.clip();
    ctx.rotate(-turn);
    ctx.translate(-lx, -ly);
    ctx.strokeStyle = 'rgba(28,22,14,0.05)';
    for (const wide of [22, 13, 6]) { ctx.lineWidth = wide; ctx.strokeRect(0, 0, w, h); }
    ctx.restore();
  }

  // The back coming over the bend, dark where it faces away, and lying down.
  if (r > 0 && most > over / 2) {
    for (let i = 0; i < parts; i += 1) {
      const t0 = Math.PI / 2 + (i / parts) * (Math.PI / 2);
      const t1 = Math.PI / 2 + ((i + 1) / parts) * (Math.PI / 2);
      if (t0 * r > most) break;
      strip(t0 * r, t1 * r, r * Math.sin(t0), r * Math.sin(t1), true, 0.34 * (1 + Math.cos((t0 + t1) / 2)) ** 1.3);
    }
  }
  if (most > over) strip(over, over + long * 2, 0, -long * 2, true, 0);
}

/** How a page turned by a button is carried: `t` from 0 to 1, over in an arc. */
export function carried(w: number, h: number, holdY: number, t: number): Point {
  const eased = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
  return { x: w - 2 * w * eased, y: holdY - Math.sin(Math.PI * eased) * h * 0.09 };
}
