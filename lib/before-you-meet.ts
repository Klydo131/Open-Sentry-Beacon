// "Before you meet": what a Guide reads in the minute before sitting down with
// one Explorer, and the two things kept afterwards.
//
//   REMEMBER   the Guide's own last note, and what this person asked prayer for
//   ASK        one question about what they said they would try
//   OPEN       the next lesson they have not finished
//   PRAY       one line of Scripture (King James Version)
//
// NOTHING NEW IS STORED. What to remember is one of the Guide's private notes;
// what they will try is one of the Guide's own follow-ups. Both are readable by
// their author alone, by database rule. No score, no count, nothing for a leader,
// and the Explorer is never shown that it exists.
//
// A NOTE NEVER BECOMES A MESSAGE. The question is made from what they said they
// would try, never from a private note or the words of a prayer request.

/** How a follow-up says it is something the Explorer chose to try. */
const TRY = 'They will try: ';

export interface MeetFacts {
  name: string;
  notes: readonly { body: string; created_at: string }[];
  /** This Explorer's own requests. */
  prayers: readonly { body: string; status: string; created_at: string }[];
  /** The Guide's own follow-ups about this Explorer. */
  followUps: readonly { id: string; title: string; due_on?: string | null; done_at?: string | null; created_at: string }[];
  meetings: readonly { startsAt: string; status: string }[];
}

export interface BeforeYouMeet {
  note: { body: string; at: string } | null;
  prayers: string[];
  /** What they said they would try, still open: its follow-up, and the words. */
  trying: { id: string; what: string; due: string | null } | null;
  ask: string;
  verse: { words: string; where: string };
}

const VERSES = [
  { words: 'Let every man be swift to hear, slow to speak, slow to wrath.', where: 'James 1:19' },
  { words: 'Bear ye one another’s burdens, and so fulfil the law of Christ.', where: 'Galatians 6:2' },
  { words: 'Let your speech be alway with grace, seasoned with salt, that ye may know how ye ought to answer every man.', where: 'Colossians 4:6' },
  { words: 'Rejoice with them that do rejoice, and weep with them that weep.', where: 'Romans 12:15' },
] as const;

const WEEK = 7 * 86_400_000;
const HOUR = 3_600_000;
const newest = <T extends { created_at: string }>(rows: readonly T[]) => [...rows].sort((a, b) => b.created_at.localeCompare(a.created_at));

export function beforeYouMeet(f: MeetFacts, now: number): BeforeYouMeet {
  const first = f.name.trim().split(/\s+/)[0] || 'there';
  const open = f.prayers.filter((p) => p.status !== 'answered');
  const tried = newest(f.followUps.filter((u) => !u.done_at && u.title.startsWith(TRY)))[0];
  const what = tried?.title.slice(TRY.length).trim() ?? '';
  const met = f.meetings.some((m) => m.status === 'done');
  const last = newest(f.notes)[0];
  return {
    note: last ? { body: last.body, at: last.created_at } : null,
    prayers: newest(open).slice(0, 2).map((p) => p.body),
    trying: tried && what ? { id: tried.id, what, due: tried.due_on ?? null } : null,
    ask: what
      ? `Hi ${first}, last time you said you would try this: “${what.replace(/[.\s]+$/, '')}”. How has it been?`
      : open.length
        ? `Hi ${first}, you asked for prayer. How are things now?`
        : met
          ? `Hi ${first}, what has stayed with you since we last talked?`
          : `Hi ${first}, what would you most like us to talk about when we meet?`,
    verse: VERSES[Math.floor(now / WEEK) % VERSES.length],
  };
}

/** Whether a time together has just begun or passed, so the two questions afterwards come first. */
export function justMet(meetings: MeetFacts['meetings'], now: number): boolean {
  return meetings.some((m) => {
    const since = now - new Date(m.startsAt).getTime();
    return (m.status === 'confirmed' || m.status === 'done') && since > HOUR / 2 && since < 72 * HOUR;
  });
}

/** What they will try, as a follow-up the Guide keeps. Empty when nothing was said. */
export function tryTitle(what: string): string {
  const said = what.replace(/\s+/g, ' ').trim().slice(0, 160);
  return said && TRY + said;
}

/** The next lesson: in the series they are part way through first, then in order. */
export function nextLesson<T extends { id: string; series_id: string | null }>(lessons: readonly T[], done: ReadonlySet<string>): T | null {
  const begun = new Set(lessons.filter((l) => done.has(l.id)).map((l) => l.series_id));
  const left = lessons.filter((l) => !done.has(l.id));
  return left.find((l) => begun.has(l.series_id)) ?? left[0] ?? null;
}
