// An appointment can say why, a silence is broken, and what happened is kept.
//
// ---------------------------------------------------------------------------
// THREE FAULTS IN THE APPOINTMENTS CARD, none of them reportable from outside
// and all three found by counting against the live database.
//
// 1. THE NOTE NOBODY COULD WRITE. `meetings.notes` has existed since migration
//    0009 with a 2000-character check, `scheduleMeeting` has accepted one since
//    it was written, `listMeetings` selects it and the Meeting type carries it.
//    The screen never passed one and never drew one. So all thirty-six
//    appointments this church has arranged carry an EMPTY note -- not because
//    nobody had anything to say, but because there was nowhere to say it.
//    Identical in shape to the library's share note, found a day earlier, which
//    is why it is worth a check rather than only a fix.
//
// 2. A SILENCE DELIVERED ON SOMEBODY'S BEHALF. The card drew only meetings less
//    than an hour past, so a proposal nobody answered simply STOPPED BEING
//    DRAWN once its date went by. Three of this church's are in that state. The
//    person who suggested the time watched their appointment disappear and had
//    no way to tell "they said no" from "they never saw it" -- and in this
//    church the second is overwhelmingly likelier, because forty-two Explorers
//    have not opened the app in a week.
//
// 3. EVERYTHING THAT ACTUALLY HAPPENED, THROWN AWAY. Thirty-three of the
//    thirty-six are in the past, and not one was visible to the two people it
//    happened between. For an app about walking with somebody over months,
//     is close to the only question a
//    Guide needs answered, and the card answered it for one hour and forgot.
//
//   node tests/an-appointment-is-remembered.mjs
// ---------------------------------------------------------------------------
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
/** Comments blanked AND whitespace collapsed. Five checks in this project have
 *  passed on prose; blanking alone preserves length and breaks distance. */
const strip = (src) => src
  .replace(/\{\/\*[\s\S]*?\*\/\}|\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, ' ')
  .replace(/\s+/g, ' ');

let bad = 0;
const ok = (cond, msg) => {
  console.log(`${cond ? 'OK  ' : 'FAIL'}  ${msg}`);
  if (!cond) bad++;
};

const src  = read('components/LiveMeetings.tsx');
const code = strip(src);
const data = strip(read('lib/live/data.ts'));
// THE HISTORY MOVED (16 November 2026) into the appointment record: rules in
// lib/meeting-record.ts, drawn by components/MeetingRecord.tsx for both halves.
const recSrc = read('components/MeetingRecord.tsx');
const recCode = strip(recSrc);
const rules = strip(read('lib/meeting-record.ts'));

// ---------------------------------------------------------------------------
// 1. THE WHOLE NOTE PATH IS CONNECTED
// ---------------------------------------------------------------------------
//
// Checked as a chain, because three of the four links were already there while
// the feature did nothing at all. The one that was missing is named first.
{
  ok(/notes\?: string/.test(data), 'the data layer takes a note');
  ok(/notes: \(meeting\.notes \|\| ''\)\.trim\(\) \|\| null/.test(data),
     'and writes it, or null rather than a row of spaces');
  // THE WHOLE SELECT STRING WAS PINNED HERE, which made this fail the day the
  // row grew columns it should have. What matters is that `notes` is still
  // asked for, not that the list is the exact one it was in September.
  ok(/\.select\('id, pairing_id, title,[^']*\bnotes\b[^']*'\)/.test(data),
     'and reads it back');

  // THE LINK THAT WAS MISSING, TWICE OVER: nowhere to type it, nowhere it showed.
  ok(/const \[notes, setNotes\] = useState\(''\)/.test(code),
     'the screen holds what was typed');
  ok(/mode, location, notes, \}\)/.test(code),
     'and passes it when the appointment is proposed');
  // BOTH PLACES A NOTE CAN APPEAR, COUNTED. The first version of this check
  // asked only whether `{m.notes && (` occurred at all -- and there are two
  // sites, the upcoming row and the history below it. Breaking one on purpose
  // left the other matching and the check stayed green, which is the same
  // "present somewhere" weakness that has now bitten this project six times.
  {
    const ahead = (code.match(/\{m\.notes && \(/g) ?? []).length;
    const past = (recCode.match(/\{r\.notes && \(/g) ?? []).length;
    ok(ahead === 1 && past === 1 && /notes: m\.notes/.test(code),
       `the note is drawn on what is ahead AND on what already happened (${ahead} + ${past} of 2)`);
  }

  ok(/maxLength=\{2000\}/.test(code),
     'capped at the column’s own limit, so a long note is stopped by the box');
  ok(/htmlFor="meeting-notes"/.test(code) && /id="meeting-notes"/.test(code),
     'and the box is labelled rather than left for a placeholder to explain');
  ok(/setNotes\(''\)/.test(code),
     'the box empties after proposing, so the next appointment starts clean');
}

// ---------------------------------------------------------------------------
// 2. A PROPOSAL THAT RAN OUT OF TIME SAYS SO
// ---------------------------------------------------------------------------
{
  ok(/const missed = all\.filter\(\(m\) => m\.status === 'proposed' && past\(m\)\)/.test(code),
     'a proposal whose time has passed unanswered is found rather than dropped');
  ok(/missed\.length > 0 && \(/.test(code),
     'and it is drawn');

  // NO BLAME IN THE WORDING. The commonest reason by far is that the other
  // person never opened the app -- which in this church is measurably true.
  ok(/nobody answered before it came round/.test(src),
     'and it says the time passed, not that somebody ignored you');

  ok(/Tidy this away/.test(src),
     'with a way to clear it that does not read as cancelling on somebody');
}

// ---------------------------------------------------------------------------
// 3. WHAT HAPPENED IS KEPT, AND COUNTED
// ---------------------------------------------------------------------------
{
  // EVERY APPOINTMENT IS IN THE RECORD, each with how it ended.
  ok(/<MeetingRecord[^/]*meetings=\{record\}/.test(code) && /const record = useMemo\(\(\) => \(rows \?\? \[\]\)\.map\(/.test(code),
     'meetings that happened are gathered instead of being filtered away (all of them reach the record)');

  // A CANCELLED ONE IS NOT A MEETING THAT TOOK PLACE: met counts only what was
  // marked as met and what was agreed and passed.
  ok(/met: counts\.held \+ counts\.agreed/.test(rules) && /case 'cancelled': return/.test(rules),
     'and a cancelled one is not counted as a meeting that took place');

  ok(/`Met \$\{record\.met\} times`/.test(recSrc),
     'the count is said out loud, which is the number a Guide actually wants');
  ok(/'Met once'/.test(recSrc),
     'and it reads properly when there has only been one');

  // FOLDED SHUT. A diary is about what is next; the record opens when somebody
  // asks the question it answers.
  ok(/<details/.test(recCode) && /<summary/.test(recCode),
     'the history is folded away rather than pushing the next appointment down');

  ok(/b\.startsAt\.localeCompare\(a\.startsAt\)/.test(rules),
     'and the most recent meeting is at the top of it');
}

// ---------------------------------------------------------------------------
// 4. THE THINGS THAT WERE ALREADY RIGHT
// ---------------------------------------------------------------------------
//
// The hour of grace exists so a meeting IN PROGRESS does not vanish off the
// card while two people are sitting in it. Splitting the list three ways is
// exactly the change that could have lost it.
{
  ok(/STILL_ON = 60 \* 60 \* 1000/.test(code),
     'a meeting already under way stays on the card for an hour');
  ok(/upcoming = all\.filter\(\(m\) => !past\(m\) && /.test(code),
     'and what is ahead is still what the card leads with');

  // AND AN ANSWERED ONE STAYS ON IT, which is the opposite of what this file
  // used to assert. The old rule filtered cancelled appointments out on the
  // grounds that "the message in the conversation" carried the news; no message
  // was ever sent, so what actually happened was the card disappearing, and the
  // person who arranged their afternoon around it had nothing to look at.
  // Asked for in these words.
  ok(!/status !== 'cancelled'/.test(code),
     'a called-off appointment is not hidden, it is drawn as called off');
  ok(/answer_name/.test(code) && /answered_at/.test(code),
     'and the row says who answered it and when');
  ok(/declineMeeting/.test(code),
     'and there is a way to say no, not only a way to say yes');
}

// ---------------------------------------------------------------------------
// 5. A CALLED-OFF APPOINTMENT OFFERS NO WAY IN (7 October 2026)
// ---------------------------------------------------------------------------
//
// Seen on a phone: an online call that had been called off still sat under
// "Upcoming appointments", counted as one, with "Join on Google Meet" on it.
// It stays on the list, as a record of who said no; but it is not ahead of
// anybody, and a button into the call sends somebody into an empty room.
{
  ok(/isStillOn = \(m: Pick<Meeting, 'status'>\): boolean => m\.status === 'proposed' \|\| m\.status === 'confirmed'/.test(data) && /const stillOn = live\.isStillOn/.test(code),
     'still on means proposed or agreed: not called off, not declined');
  ok(/const join = stillOn\(m\) \? joinUrl\(/.test(code) && /const map = stillOn\(m\) \? placeUrl\(/.test(code),
     'a called-off or declined appointment offers no join button and no map');
  ok(/upcoming\.filter\(stillOn\)\.length/.test(code) && !/>\{upcoming\.length\}</.test(code),
     'the number beside Upcoming appointments counts only what is still on');
  // The side panel's calendar draws the same appointments: there too, one that
  // is off says so and has no join link.
  const desk = strip(read('components/CalendarCard.tsx'));
  const feed = strip(read('components/MyCalendar.tsx'));
  ok(/const on = ahead && \(r\.status === 'proposed' \|\| r\.status === 'confirmed'\)/.test(desk) && /const link = on \? joinUrl\(/.test(desk)
       && /r\.status === 'cancelled' \? 'Called off'/.test(desk) && /\{said && /.test(desk),
     'in the calendar, a called-off appointment says so and offers no join link');
  // AND ONCE IT IS OFF, IT CAN BE CLEARED: . From this person's list only, on this
  // device: the other person may not have seen who said no yet, and deleting
  // the row would take that away from them.
  const cleared = strip(read('lib/live/cleared-meetings.ts'));
  ok(/!stillOn\(m\) && \( <button[^>]*onClick=\{\(\) => setCleared\(clearMeeting\(m\.id\)\)\}/.test(code) && /Clear from my list/.test(code),
     'a called-off or declined appointment has Clear from my list');
  ok(/upcoming = all\.filter\(\(m\) => !past\(m\) && !\(cleared\.has\(m\.id\) && !stillOn\(m\)\)\)/.test(code)
       && /live\.isStillOn\(m\) \|\| m\.status === 'done' \|\| m\.status === 'missed'\s+\|\| \(!cleared\.has\(m\.id\)/.test(feed),
     'and once cleared it is gone from the card and the calendar, but only if it is off');
  ok(/localStorage\.setItem\(KEY/.test(cleared) && !/deleteMeeting|\.delete\(\)/.test(code + cleared),
     'clearing deletes nothing: the other person keeps the record');
  ok(/slice\(-MOST\)/.test(cleared) && /catch/.test(cleared),
     'and the cleared list is bounded and survives storage being unavailable');
  // The dark looks repaint grey writing light and leave a grey-200 fill light,
  // which made "Called off" pale on pale. A white pill is repainted as a panel.
  ok(!/bg-slate-200[^"]*text-slate-700/.test(code) && (code.match(/bg-white px-2 py-0\.5 text-xs font-bold text-slate-700 ring-1 ring-navy\/10/g) ?? []).length === 2,
     '"Called off" and "Not this time" are drawn so every look can read them');
}

console.log(bad === 0 ? '\nRESULT: ALL OK' : `\nRESULT: ${bad} FAILURE(S)`);
process.exit(bad === 0 ? 0 : 1);
