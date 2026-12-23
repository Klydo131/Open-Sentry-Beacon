// Who a Guide could turn to first today, and why, in one plain line.
//
// ---------------------------------------------------------------------------
// A REASON, NEVER A SCORE (23 December 2026). Somebody walking with five people
// opens the app with ten minutes to spare. The list was in the order they were
// paired, so the person who wrote last night could be at the bottom.
//
//   ONLY WHAT IS WAITING ON THE GUIDE moves anybody up: something an Explorer
//   asked, or something the two of them agreed. How often a person opens the
//   app is not here and never decides anything.
//   ONE REASON EACH, in a fixed order that anybody can read below. No number,
//   no colour for "at risk", nothing kept, and nobody else sees it.
//   NOTHING TO SAY IS SAID BY SAYING NOTHING. The rest stay in their own order.
// ---------------------------------------------------------------------------

export interface TurnFacts {
  /** Prayer requests of theirs nobody has answered yet. */
  prayers: number;
  /** Messages from them the Guide has not read. */
  unread: number;
  meetings: readonly { startsAt: string; status: string; theirs: boolean }[];
  /** The Guide's own follow-ups about them that are not done. YYYY-MM-DD. */
  due: readonly (string | null)[];
}

export type Turn = { kind: 'prayer' | 'time' | 'wrote' | 'meeting' | 'follow-up' | 'did-you-meet'; words: string };

export const TURN_MARK: Record<Turn['kind'], string> = {
  prayer: '🙏', time: '📅', wrote: '💬', meeting: '🤝', 'follow-up': '📋', 'did-you-meet': '📅',
};

const HOUR = 3_600_000;
const ORDER: Turn['kind'][] = ['prayer', 'time', 'wrote', 'meeting', 'follow-up', 'did-you-meet'];

const localDay = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const clock = (d: Date) => d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
/** "Thursday", and the date too when Thursday could be another week's. */
const day = (d: Date, now: number) => d.toLocaleDateString(undefined, Math.abs(d.getTime() - now) < 6 * 24 * HOUR ? { weekday: 'long' } : { weekday: 'long', day: 'numeric', month: 'long' });

export function whyTurnTo(f: TurnFacts, now: number): Turn | null {
  const at = (m: { startsAt: string }) => new Date(m.startsAt).getTime();
  const soonest = [...f.meetings].sort((a, b) => at(a) - at(b));
  if (f.prayers > 0) return { kind: 'prayer', words: f.prayers === 1 ? 'Asked for prayer' : `${f.prayers} prayer requests waiting` };
  const asked = soonest.find((m) => m.theirs && m.status === 'proposed' && at(m) > now);
  if (asked) return { kind: 'time', words: `Would like to meet on ${day(new Date(asked.startsAt), now)}. Can you?` };
  if (f.unread > 0) return { kind: 'wrote', words: f.unread === 1 ? 'Wrote to you' : `Wrote to you, ${f.unread} messages` };
  const next = soonest.find((m) => m.status === 'confirmed' && at(m) > now - HOUR && at(m) < now + 36 * HOUR);
  if (next) {
    const d = new Date(next.startsAt);
    const tomorrow = new Date(now); tomorrow.setDate(tomorrow.getDate() + 1);
    const on = localDay(d) === localDay(new Date(now)) ? 'today' : localDay(d) === localDay(tomorrow) ? 'tomorrow' : `on ${day(d, now)}`;
    return { kind: 'meeting', words: `You meet ${on} at ${clock(d)}` };
  }
  const today = localDay(new Date(now));
  if (f.due.some((d) => d && d.slice(0, 10) <= today)) return { kind: 'follow-up', words: 'You said you would follow up' };
  const open = [...soonest].reverse().find((m) => m.status === 'confirmed' && at(m) <= now - HOUR && at(m) > now - 21 * 24 * HOUR);
  if (open) return { kind: 'did-you-meet', words: `Did you meet on ${day(new Date(open.startsAt), now)}?` };
  return null;
}

/** Those with a reason first, in the order above; everybody else as they were. */
export function turnFirst<T extends { id: string }>(people: readonly T[], reasons: Readonly<Record<string, Turn | null>>): T[] {
  const place = (p: T) => { const why = reasons[p.id]; return why ? ORDER.indexOf(why.kind) : ORDER.length; };
  return people.map((p, i) => ({ p, i })).sort((a, b) => place(a.p) - place(b.p) || a.i - b.i).map(({ p }) => p);
}
