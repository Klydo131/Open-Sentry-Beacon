// "Did you meet?", "Same time next week?", and the one reason beside a name on
// a Guide's list (lib/after-meeting.ts, lib/turn-first.ts).
//
//   node tests/meeting-again-is-easy.mjs

import { build } from 'esbuild';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

process.env.TZ = 'America/New_York'; // a place whose clocks change
let bad = 0;
const ok = (c, m) => { if (!c) bad += 1; console.log(`${c ? 'OK ' : 'BAD'} ${m}`); };
const dir = mkdtempSync(join(tmpdir(), 'again-'));
const load = async (entry) => {
  const out = join(dir, `${entry.replace(/\W/g, '_')}.mjs`);
  await build({ entryPoints: [entry], bundle: true, platform: 'node', format: 'esm', outfile: out, logLevel: 'error', alias: { '@': resolve('.') } });
  return import(pathToFileURL(out).href);
};
const { afterMeeting, sameTimeNext } = await load('lib/after-meeting.ts');
const { whyTurnTo, turnFirst } = await load('lib/turn-first.ts');

const now = new Date(2026, 11, 23, 12, 0).getTime(); // a Wednesday
const at = (days, h = 15) => new Date(2026, 11, 23 + days, h, 0).toISOString();
const m = (id, days, status, h) => ({ id, title: id, startsAt: at(days, h), mode: 'online', status });

ok(afterMeeting([m('a', -2, 'confirmed')], now)?.ask === 'did-you-meet', 'an agreed time that has passed is asked about');
ok(afterMeeting([m('a', -2, 'confirmed'), m('b', 5, 'confirmed')], now)?.ask === 'did-you-meet', 'even when another is arranged');
const again = afterMeeting([m('a', -9, 'done'), m('b', -2, 'done')], now);
ok(again?.ask === 'next-time' && again.meeting.id === 'b' && again.at.getTime() === new Date(at(5)).getTime(), 'after the last time they met, the same day and hour is offered');
ok(['proposed', 'confirmed'].every((s) => afterMeeting([m('a', -2, 'done'), m('b', 4, s)], now) === null), 'nothing is offered once something is arranged');
ok(afterMeeting([m('a', -2, 'done'), m('b', 4, 'cancelled')], now)?.ask === 'next-time', 'one that was called off does not count as arranged');
ok(afterMeeting([m('a', -30, 'done')], now) === null && afterMeeting([m('a', -30, 'confirmed')], now) === null, 'after three weeks it goes quiet');
ok(afterMeeting([m('a', -2, 'missed')], now) === null && afterMeeting([], now) === null, 'and it says nothing about one that did not happen');
ok(afterMeeting([{ ...m('a', 0, 'confirmed'), startsAt: new Date(now - 20 * 60_000).toISOString() }], now) === null, 'nor in the middle of one');
const spring = sameTimeNext(new Date(2026, 2, 5, 10, 0).toISOString(), new Date(2026, 2, 5, 12, 0).getTime());
ok(spring.getHours() === 10 && spring.getDate() === 12, 'ten o\u2019clock stays ten o\u2019clock when the clocks change');
ok(sameTimeNext(at(-15), now).getTime() > now, 'and the time offered is always ahead');

const none = { prayers: 0, unread: 0, meetings: [], due: [], since: at(-60), wrote: at(-1) };
const mt = (days, status, theirs = false, h = 15) => ({ startsAt: at(days, h), status, theirs });
const why = (f) => whyTurnTo({ ...none, ...f }, now);
ok(why({}) === null, 'no reason is no reason: nothing is said');
ok(why({ prayers: 1, unread: 4 })?.kind === 'prayer', 'prayer comes before a message');
ok(why({ meetings: [mt(3, 'proposed', true)], unread: 1 })?.kind === 'time', 'a time they suggested is waiting for an answer');
ok(why({ meetings: [mt(3, 'proposed', false)] }) === null, 'one the Guide suggested is not waiting on the Guide');
ok(why({ meetings: [mt(-1, 'proposed', true)] }) === null, 'nor one whose time has gone');
ok(/today/.test(why({ meetings: [mt(0, 'confirmed')] })?.words) && /tomorrow/.test(why({ meetings: [mt(1, 'confirmed')] })?.words), 'a meeting today or tomorrow says so');
ok(why({ meetings: [mt(4, 'confirmed')] }) === null, 'one later in the week can wait');
ok(why({ due: ['2026-12-23'] })?.kind === 'follow-up' && why({ due: ['2026-12-24', null] }) === null, 'a follow-up counts on its day and not before');
ok(why({ meetings: [mt(-2, 'confirmed')] })?.kind === 'did-you-meet', 'and a time that passed is asked about');
ok(/\d/.test(why({ meetings: [mt(12, 'proposed', true)] })?.words) && !/\d/.test(why({ meetings: [mt(3, 'proposed', true)] })?.words), 'a day in another week has its date');
ok(why({ wrote: at(-13) }) === null && /2 weeks/.test(why({ wrote: at(-15) })?.words), 'two weeks with no word from either is said, and not before');
ok(why({ wrote: at(-40), meetings: [mt(-5, 'done')] }) === null, 'having met counts as much as having written');
ok(why({ wrote: at(-40), touched: at(-3) }) === null && why({ wrote: null, touched: at(-3) }) === null && why({ wrote: at(-40), touched: at(-20) })?.kind === 'silence', 'the Guide can say they were in touch another way, for two weeks');
ok(['proposed', 'confirmed'].every((s) => why({ wrote: at(-40), meetings: [mt(9, s)] }) === null), 'and so does having something arranged');
ok(/yet/.test(why({ wrote: null, since: at(-4) })?.words) && why({ wrote: null, since: at(-1) }) === null, 'a new pair who have not begun have a few days first');
ok(why({ wrote: undefined }) === null, 'what could not be read is not called silence');
ok(why({ wrote: at(-200) })?.words.endsWith('over three months') && why({ wrote: at(-40), due: ['2026-12-01'] })?.kind === 'follow-up', 'a long silence is not counted out, and anything waiting comes before it');
const said = readFileSync('components/SayHello.tsx', 'utf8').replace(/^\/\/.*$/gm, '');
ok(!/miss(ed)? you|where have you|have not seen you|sendMessage|\.insert|live\./i.test(said), 'the words offered never say they were counted, and nothing is sent');
for (const f of ['components/live/GuidePages.tsx', 'app/dm/[id]/page.tsx']) ok(/<SayHello/.test(readFileSync(f, 'utf8')), `${f} offers a way to begin`);
const { draftKey } = await load('lib/drafts.ts');
ok(draftKey('p', 'guide') !== draftKey('p', 'explorer') && draftKey('p', null) === null && draftKey('', 'guide') === null, 'an unsent message is kept for its writer, never for the conversation alone');
for (const f of ['components/Chat.tsx', 'components/live/TalkSurface.tsx']) { const s = readFileSync(f, 'utf8'); ok((s.match(/(useDraft|clearDraft)\((?=[^)])/g) ?? []).length === (s.match(/(useDraft|clearDraft)\(draftKey\(/g) ?? []).length, `${f} names the writer each time`); }
ok(/if \(!asked && now - at\.current < QUIET_MS\) return;/.test(readFileSync('components/Celebration.tsx', 'utf8')), 'an effect somebody chose is never swallowed by another celebration');
const people = ['a', 'b', 'c', 'd'].map((id) => ({ id }));
const order = turnFirst(people, { a: null, b: why({ due: ['2026-12-01'] }), c: why({ wrote: at(-30) }), d: why({ prayers: 1 }) }).map((p) => p.id).join('');
ok(order === 'dbca', `those waiting come first and the rest stay as they were (${order})`);
ok(!/score|last_seen|engag/i.test(readFileSync('lib/turn-first.ts', 'utf8').replace(/^\/\/.*$/gm, '')), 'no score, and nothing about how often somebody opens the app');
for (const f of ['components/LiveMeetings.tsx', 'components/Meetings.tsx']) ok(/<AfterMeeting/.test(readFileSync(f, 'utf8')), `${f} asks`);

console.log(bad ? `\n${bad} failed.` : '\nALL OK');
process.exit(bad ? 1 : 0);
