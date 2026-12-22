// Today's mix: three short things, one after another, instead of one thing over
// and over. Something to wake the ear, something learnt before that has gone
// weakest, and something new. Why a mix: docs/MUSIC-RESEARCH.md.
//
// It is worked out from the day and from what is already kept on this phone, so
// nothing new is kept about anybody and the mix is the same all day. There is
// no count of days in a row, on purpose: somebody who comes back after a month
// has lost nothing.

export interface Tried { id: string; stars: number; times: number }
export interface MixPart { kind: 'game' | 'again' | 'new'; id: string }

/** The day where the person is, as one number that goes up by one. */
export const dayNumber = (now: Date) => Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86_400_000);

/**
 * `pieces` in the order they are taught, with how each has gone. Before
 * anything has been played there is nothing to mix: the first lesson is the
 * way in, and this gives back an empty list.
 */
export function todaysMix(day: number, pieces: Tried[]): MixPart[] {
  const known = pieces.filter((p) => p.times > 0);
  if (!known.length) return [];
  const mix: MixPart[] = [{ kind: 'game', id: day % 2 ? 'echo' : 'read' }];
  // The weakest of them; among equals a different one each day.
  const least = Math.min(...known.map((p) => p.stars));
  const weak = known.filter((p) => p.stars === least);
  mix.push({ kind: 'again', id: weak[day % weak.length].id });
  const fresh = pieces.find((p) => p.times === 0);
  if (fresh) mix.push({ kind: 'new', id: fresh.id });
  return mix;
}
