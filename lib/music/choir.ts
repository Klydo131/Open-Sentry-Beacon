// A hymn as a choir sings it: soprano, alto, tenor and bass.
//
// A hymnal prints four voices on two staves and names none of them. Mostly the
// two on a staff share a stem, so to a reader of print they are one part that
// plays two notes. Nobody could hear their own line, and the lowest line was a
// few stray notes, which also made the key come out wrong. Where a piece is
// plainly written that way, it is taken apart here. Any other piece is left
// exactly as it was read.

import type { Score, ScoreLine, ScoreNote } from '@/lib/music/musicxml';

/** Soprano, alto, tenor, bass: about as low and as high as each is ever written. */
const VOICES = [
  { id: 'S', name: 'Soprano', low: 57, high: 84 },
  { id: 'A', name: 'Alto', low: 52, high: 77 },
  { id: 'T', name: 'Tenor', low: 45, high: 72 },
  { id: 'B', name: 'Bass', low: 36, high: 65 },
] as const;

const SAME = 1e-6;

/** Two voices out of one staff, or null when it is not written for two. */
function twoVoices(notes: ScoreNote[]): [ScoreNote[], ScoreNote[]] | null {
  const all = [...notes].sort((a, b) => a.start - b.start || b.midi - a.midi);
  const upper: ScoreNote[] = [];
  const lower: ScoreNote[] = [];
  let moments = 0;
  let pairs = 0;
  let crowded = 0;
  for (let i = 0; i < all.length;) {
    let j = i;
    while (j < all.length && all[j].start - all[i].start < SAME) j++;
    const now = all.slice(i, j);
    i = j;
    moments++;
    if (now.length > 2) crowded++;
    const holds = (v: ScoreNote[]) => { const n = v[v.length - 1]; return !!n && n.start + n.length > now[0].start + SAME; };
    if (now.length > 1) {
      // The words are printed once, for both.
      const word = now.find((n) => n.lyric);
      const sung = (n: ScoreNote) => (word && !n.lyric ? { ...n, lyric: word.lyric, ...(word.joins ? { joins: true } : {}) } : n);
      pairs++;
      upper.push(sung(now[0]));
      const last = now[now.length - 1];
      lower.push(sung(last));
      // A voice that divides for a moment keeps its other note.
      for (const n of now.slice(1, -1)) (now[0].midi - n.midi < n.midi - last.midi ? upper : lower).push(n);
    } else if (holds(lower) && !holds(upper)) upper.push(now[0]);
    else if (holds(upper) && !holds(lower)) lower.push(now[0]);
    else { upper.push(now[0]); lower.push(now[0]); } // one note for both: they sing it together
  }
  return moments >= 8 && pairs >= 0.6 * moments && crowded <= 0.08 * moments ? [upper, lower] : null;
}

/** The same score with its four voices apart, or the score itself when it is not such a piece. */
export function asChoir(score: Score): Score {
  // Two staves, with nothing printed beside either.
  const staffOf = (l: ScoreLine) => /^P([12])\/[12]$/.exec(l.id)?.[1];
  if (!score.lines.every((l) => staffOf(l) && /^Part [12]( · voice [12])?$/.test(l.name))) return score;
  const voices: ScoreNote[][] = [];
  for (const staff of ['1', '2']) {
    const two = twoVoices(score.lines.filter((l) => staffOf(l) === staff).flatMap((l) => l.notes));
    if (!two) return score;
    voices.push(...two);
  }
  const fits = VOICES.every((v, i) => voices[i].filter((n) => n.midi >= v.low && n.midi <= v.high).length >= 0.97 * voices[i].length);
  if (!fits) return score;
  return { ...score, lines: VOICES.map((v, i) => ({ id: v.id, name: v.name, notes: voices[i] })) };
}
