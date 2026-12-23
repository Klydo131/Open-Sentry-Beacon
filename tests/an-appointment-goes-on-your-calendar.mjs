// "Used before" and "Add to calendar" on an appointment (lib/used-before.ts,
// lib/appointment-calendar.ts).
//
//   node tests/an-appointment-goes-on-your-calendar.mjs

import { build } from 'esbuild';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

process.env.TZ = 'America/New_York';
let bad = 0;
const ok = (c, m) => { if (!c) bad += 1; console.log(`${c ? 'OK ' : 'BAD'} ${m}`); };
const dir = mkdtempSync(join(tmpdir(), 'cal-'));
const load = async (entry) => {
  const out = join(dir, `${entry.replace(/\W/g, '_')}.mjs`);
  await build({ entryPoints: [entry], bundle: true, platform: 'node', format: 'esm', outfile: out, logLevel: 'error', alias: { '@': resolve('.') } });
  return import(pathToFileURL(out).href);
};
const { usedBefore } = await load('lib/used-before.ts');
const { appointmentFile, appointmentGoogleLink } = await load('lib/appointment-calendar.ts');

const past = (n, mode, location, title = 'Study') => ({ title, startsAt: `2026-12-${String(n).padStart(2, '0')}T10:00:00Z`, mode, location });
const list = [
  past(1, 'online', 'https://zoom.us/j/1 (passcode 42)'), past(2, 'online', 'https://ZOOM.us/j/1 (passcode 42)', 'Newer'),
  past(3, 'online', ''), past(4, 'in_person', 'Church hall, 12 Rizal St, Imus'), past(5, 'online', 'https://calls.example.org/a'),
];
const on = usedBefore(list, 'online');
ok(on.length === 2 && on[0].label === 'calls.example.org' && on[1].label === 'Zoom call', `newest first, each once, named (${on.map((u) => u.label).join(', ')})`);
ok(on[1].value.includes('passcode 42') && /Newer/.test(on[1].detail), 'the passcode comes back with the link, and the last time it was used');
const places = usedBefore(list, 'in_person');
ok(places.length === 1 && places[0].label === 'Church hall' && places[0].detail === '12 Rizal St, Imus', 'a place is its name, then where it is, and never a link');
ok(usedBefore(Array.from({ length: 9 }, (_, i) => past(i + 1, 'online', `room ${i}`)), 'online').length === 4, 'four at most');

const a = { id: 'abc', title: 'Study; Mark, 1', startsAt: '2026-12-30T05:30:00+08:00', mode: 'online', location: 'https://zoom.us/j/1 (passcode 42)' };
const text = await appointmentFile([a], 'App', Date.UTC(2026, 11, 23)).text();
const two = await appointmentFile([a, { ...a, id: 'def' }], 'App').text();
ok((two.match(/BEGIN:VEVENT/g) ?? []).length === 2 && (two.match(/BEGIN:VCALENDAR/g) ?? []).length === 1, 'several go in one file');
ok(/\r\nDTSTART:20261229T213000Z\r\nDTEND:20261229T223000Z\r\n/.test(text), 'the exact moment, wherever each of them is');
ok(/UID:appointment-abc\r\n/.test(text), 'adding it twice updates it');
ok((text.match(/BEGIN:VALARM/g) ?? []).length === 2 && /TRIGGER:-P1D/.test(text) && /TRIGGER:-PT1H/.test(text), 'a reminder a day and an hour before');
ok(text.includes('SUMMARY:Study\\; Mark\\, 1') && text.includes('LOCATION:https://zoom.us/j/1\r\n'), 'the title is safe and the link is where');
ok(text.split('\r\n').every((l) => new TextEncoder().encode(l).length <= 75), 'no line is too long');
// Put together here: no whole address that somebody could own is in this project.
const GMAIL = ['someone', 'gmail.com'].join('@');
const url = (email, extra = {}) => new URL(appointmentGoogleLink({ ...a, ...extra }, email));
ok(url().hostname === 'calendar.google.com' && url().searchParams.get('dates') === '20261229T213000Z/20261229T223000Z', 'the Google page has the same moment');
ok(url(GMAIL).searchParams.get('authuser') === GMAIL, 'and opens the person\u2019s own Google account');
ok(!url('ana@church.example').href.includes('church.example') && !url().searchParams.has('authuser'), 'an address that is not Google\u2019s is never sent there');
ok(url(null, { mode: 'in_person', location: 'Church hall, Imus' }).searchParams.get('location') === 'Church hall, Imus', 'a place is a place');

// The month, in a place whose clocks change.
const { monthGrid, dayKeyOf } = await load('lib/month-grid.ts');
for (const [y, m, weeks] of [[2026, 1, 4], [2026, 2, 5], [2026, 10, 5], [2026, 7, 6]]) {
  const days = monthGrid(y, m);
  ok(days.length === weeks * 7 && new Set(days.map(dayKeyOf)).size === days.length && days[0].getDay() === 0 && days.filter((d) => d.getMonth() === m).length === new Date(y, m + 1, 0).getDate(),
     `${y}-${m + 1} is ${weeks} whole weeks, Sunday first, each day once`);
}

const code = (f) => readFileSync(f, 'utf8');
for (const f of ['components/LiveMeetings.tsx', 'components/Meetings.tsx']) {
  ok((code(f).match(/<UsedBefore/g) ?? []).length === 2 && /<AddToCalendar/.test(code(f)), `${f} offers all of it`);
  const given = code(f).match(/appointment=\{\{([^}]*)\}\}/)?.[1] ?? 'notes';
  ok(!/note|name|with/i.test(given), `${f} gives the calendar no name and no note`);
}
// The side panel's calendar: what it asks for, and where it is.
const data = code('lib/live/data.ts');
const mine = data.slice(data.indexOf('export async function listMyMeetings'), data.indexOf('/** Everything arranged for this pairing'));
ok(/\.select\('id, pairing_id, title, starts_at, mode, location, status'\)/.test(mine) && !/notes|answer/.test(mine), 'the calendar never asks for the notes');
const rails = code('components/RoomRails.tsx');
const panel = rails.slice(rails.indexOf('<DeskTuck'));
ok(panel.indexOf('<Calendar ') > 0 && panel.indexOf('<Calendar ') < panel.indexOf('<RoomCard'), 'it is the first thing in the side panel, for everybody');
ok(!/'\/calendar'/.test(rails), 'and it is not a room in the menu');
ok(/dynamic\(\(\) => import\('@\/components\/MyCalendar'\)/.test(rails), 'no page waits for it');
ok(/<RightRail[\s\S]*?\n\s+live\n/.test(code('components/LiveAppShell.tsx')) && !/^\s+live\s*$/m.test(code('components/AppShell.tsx')), "a church's own app never draws the sample's appointments");
ok(/f\.href === CALENDAR\) openCalendar\(\)/.test(code('components/AppSearch.tsx')) && /onOpenCalendar\(\(\) => \{ if \(!asColumn\(\)\) setOpen\(true\)/.test(code('components/DeskDrawer.tsx')), 'searching for it opens the panel');
const add = code('components/AddToCalendar.tsx');
ok(add.indexOf('downloadBlob(') < add.indexOf('window.open('), 'with both ticked, the file is saved before another page opens');
ok(!/useEffect\([^;]*add\(/.test(add), 'nothing is added to a calendar without a press');

console.log(bad ? `\n${bad} failed.` : '\nALL OK');
process.exit(bad ? 1 : 0);
