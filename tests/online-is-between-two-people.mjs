// "Typing" and "Last online": the app half. Who may see them is the database's,
// and is proved by supabase/tests/online-is-between-two-people.sql.
//
//   node tests/online-is-between-two-people.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
const code = (p) => read(p).replace(/\/\*[\s\S]*?\*\/|^\s*\/\/[^\n]*$/gm, '');
let bad = 0;
const ok = (c, m) => { if (!c) bad++; console.log(`${c ? 'OK  ' : 'FAIL'}  ${m}`); };
const { whereaboutsLine } = await import(pathToFileURL(path.join(root, 'lib/talk/whereabouts.ts')).href);
const { dayWords, weekOn } = await import(pathToFileURL(path.join(root, 'lib/meeting-day.ts')).href);

const now = new Date(2026, 11, 24, 15, 0);
const at = (...a) => new Date(...a).toISOString();
const line = (w) => whereaboutsLine({ shown: true, ...w }, now);
ok(whereaboutsLine(null) === '' && line({}) === '', 'nothing known, nothing said');
ok(line({ online: true, typing: true }) === 'typing' && line({ online: true }) === 'Online', 'typing comes before online');
ok(/^Last online \d/.test(line({ seen: at(2026, 11, 24, 9, 5) })), 'today is given as a time');
ok(/^Last online yesterday, /.test(line({ seen: at(2026, 11, 23, 23, 55) })), 'late last night is yesterday');
ok(line({ seen: at(2026, 11, 20, 9, 0) }) === 'Last online Sunday', 'earlier this week is a day, with no time');
ok(!/:/.test(line({ seen: at(2026, 11, 2, 9, 0) })), 'and before that a date, with no time');

const sql = code('supabase/migrations/20261224120000_online_is_between_two_people.sql');
ok(/enable row level security/.test(sql) && !/create policy/i.test(sql) && !/supabase_realtime/.test(sql), 'the table has no read rule and is not broadcast');
const uses = fs.readdirSync(path.join(root, 'supabase/migrations')).filter((f) => /last_online/.test(read(`supabase/migrations/${f}`).replace(/--[^\n]*/g, '')));
ok(uses.length === 1, 'and no other database change reads it: it feeds no count, no list and no reminder');
ok(read('scripts/fresh-install.sh').includes('online-is-between-two-people.sql'), 'the database proof runs on every fresh install');
const live = code('lib/live/last-online.ts');
ok(!/channel\(|\.subscribe\(/.test(live) && /document\.hidden/.test(live), 'it is asked for, not broadcast, and only from a screen being looked at');
ok(/p_pairing: pairingId, p_typing: typing \}/.test(live) && (live.match(/\.rpc\('talk_pulse'/g) ?? []).length === 1, 'and what is being written is never sent, only that something is');
ok(/last-online|myLastOnline/.test(code('lib/live/my-data.ts')), 'a person\'s own copy of their data has it');
for (const p of ['app/privacy/page.tsx', 'app/privacy/young/page.tsx']) ok(/last online|online/i.test(code(p)), `${p} says so`);

const soon = (...a) => dayWords(at(...a), now);
ok(/^Today at/.test(soon(2026, 11, 24, 19, 0)) && /^Tomorrow at/.test(soon(2026, 11, 25, 7, 0)) && /^Sunday at/.test(soon(2026, 11, 27, 7, 0)), 'the next appointment is said as somebody would say it');
ok(!/^Thursday at/.test(soon(2026, 11, 31, 19, 0)), 'and a week away is a date, so it is not taken for today');
ok(weekOn(at(2026, 11, 26, 19, 0), now).getTime() === new Date(2027, 0, 2, 19, 0).getTime(), 'a week on from a coming one');
ok(weekOn(at(2026, 11, 1, 19, 0), now).getTime() === new Date(2026, 11, 29, 19, 0).getTime(), 'and from one long past, the first still to come');

console.log(bad ? `${bad} FAILED` : 'ALL OK');
process.exit(bad ? 1 : 0);
