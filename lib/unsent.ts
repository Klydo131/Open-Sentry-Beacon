// "Not sent. Try again": a message that met no signal, kept where it was said.
//
// ON THIS DEVICE ONLY, under the conversation and the writer, like a draft
// (lib/drafts.ts), and under the same prefix, so signing out removes it too.
//
// A RETRY MUST NOT SAY IT TWICE. The signal can drop after the message arrived
// and before the phone heard so. The database gives every message its own id, so
// the phone cannot name one; instead it remembers the newest message it had seen,
// and before trying again it looks for its own words after that. Both times are
// the server's, so a phone with a wrong clock makes no difference.

import { useCallback, useEffect, useState } from 'react';

export interface Unsent {
  id: string;
  body: string;
  replyTo: string | null;
  effect: string | null;
  /** The newest message this phone had seen when it tried. Empty: none. */
  after: string;
}

const PREFIX = 'hb-draft:unsent:';
const MOST = 20;

const isUnsent = (u: unknown): u is Unsent => {
  const x = u as Unsent | null;
  return !!x && typeof x.id === 'string' && typeof x.body === 'string' && typeof x.after === 'string'
    && (x.replyTo === null || typeof x.replyTo === 'string') && (x.effect === null || typeof x.effect === 'string');
};

export function readUnsent(key: string | null): Unsent[] {
  if (!key) return [];
  try {
    const rows: unknown = JSON.parse(localStorage.getItem(PREFIX + key) ?? '[]');
    return Array.isArray(rows) ? rows.filter(isUnsent).slice(0, MOST) : [];
  } catch { return []; }
}

/** False when this device would not keep it, so the words must stay in the box. */
function write(key: string, rows: Unsent[]): boolean {
  try {
    if (rows.length) localStorage.setItem(PREFIX + key, JSON.stringify(rows));
    else localStorage.removeItem(PREFIX + key);
    return true;
  } catch { return false; }
}

/** No answer from the network, as against the church's database saying no. */
export function noSignal(cause: unknown): boolean {
  return /failed to fetch|networkerror|network request failed|load failed|fetch failed/i.test(cause instanceof Error ? cause.message : String(cause));
}

/** Whether the words did arrive after all. */
export function arrived(u: Pick<Unsent, 'body' | 'after'>, me: string, messages: readonly { sender_id: string; body: string; created_at: string }[]): boolean {
  return messages.some((m) => m.sender_id === me && m.created_at > u.after && m.body.trim() === u.body.trim());
}

/** What is waiting in one conversation, and the two things that change it. */
export function useUnsent(key: string | null) {
  const [held, setHeld] = useState<{ key: string | null; rows: Unsent[] }>({ key: null, rows: [] });
  useEffect(() => { setHeld({ key, rows: readUnsent(key) }); }, [key]);
  // Under the conversation it was said in, which may not be the one now open.
  const change = useCallback((where: string, rows: Unsent[]) => {
    const kept = write(where, rows);
    if (kept) setHeld((was) => (was.key === where ? { key: where, rows } : was));
    return kept;
  }, []);
  const keep = useCallback((where: string, u: Omit<Unsent, 'id'>) => {
    const rows = readUnsent(where);
    return rows.length < MOST && change(where, [...rows, { ...u, id: `${Date.now()}-${rows.length}` }]);
  }, [change]);
  const drop = useCallback((where: string, id: string) => { change(where, readUnsent(where).filter((u) => u.id !== id)); }, [change]);
  return { unsent: held.key === key ? held.rows : [], keep, drop };
}
