'use client';

// How practice has gone, kept on this phone and nowhere else: a best score, a
// last score and a count for each piece. A convenience: a phone that will not
// keep it (private browsing) still practises.

import { cleanRecords, withResult, type PracticeRecord } from '@/lib/music/practice';

const KEY = 'beacon:music-practice';
/** Learn's result is kept beside Play's, under its own name. */
const learnKey = (piece: string) => `${piece}.learn`;

export interface PieceRecord { play?: PracticeRecord; learn?: PracticeRecord }

export function records(): { [piece: string]: PracticeRecord } {
  try { return cleanRecords(JSON.parse(localStorage.getItem(KEY) ?? '{}')); } catch { return {}; }
}

export function recordOf(piece: string, all = records()): PieceRecord {
  return { play: all[piece], learn: all[learnKey(piece)] };
}

export function keepResult(piece: string, way: 'learn' | 'play', score: number): PieceRecord {
  const next = withResult(records(), way === 'learn' ? learnKey(piece) : piece, score);
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* not kept here */ }
  return recordOf(piece, next);
}
