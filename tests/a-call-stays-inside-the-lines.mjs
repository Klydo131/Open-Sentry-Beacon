// A call stays inside the lines: the app half.
//
// Video and voice calls in the chat (docs/VIDEO-CALLS.md). The database half
// -- who may call whom, the church's switch, minors, the log nobody rewrites --
// is proved in supabase/tests/a-call-stays-inside-the-lines.sql against a
// database built from nothing. This holds what the screens and the server
// function must do:
//
//   * the Report button is on the call screen, in words, at the top, and
//     hang-up is at the bottom: never side by side;
//   * the screen says what is kept, and a minor is told the call is logged;
//   * the camera is asked for before anybody is rung, and every track is
//     stopped when the call ends;
//   * the browser never writes a call or its connection details directly,
//     and never holds the relay's secret;
//   * the relay function gives a password only to somebody in the call;
//   * a leader's Call button is offered for Guides only;
//   * the tutorial's call asks for no camera and reaches no server.
//
//   node tests/a-call-stays-inside-the-lines.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
const code = (p) => read(p).replace(/^\s*\/\/[^\n]*$/gm, '').replace(/\{\/\*[\s\S]*?\*\/\}/g, '');
let bad = 0;
const ok = (c, m) => { if (!c) bad++; console.log(`${c ? 'OK  ' : 'FAIL'}  ${m}`); };

// THE CALL SCREEN.
{
  const screen = code('components/talk/CallScreen.tsx');
  const report = screen.indexOf('data-call-report');
  const hangUp = screen.indexOf('data-call-hang-up');
  ok(report > 0 && hangUp > 0, 'the call screen has a Report button and a hang-up button');
  ok(report < hangUp && screen.slice(report, hangUp).includes('data-call-kept'),
     'Report is drawn at the top and hang-up at the bottom, with the screen between them');
  ok(/'Report'/.test(screen), 'Report is written out in words, not only drawn');
  ok(/data-call-kept/.test(screen) && /Nothing is recorded/.test(screen),
     'the screen says that nothing is recorded');
  ok(/minor\s*\?[\s\S]{0,40}'This call is logged/.test(screen), 'a minor is told the call is logged');
}

// THE HOST THAT RUNS A REAL CALL.
{
  const host = code('components/live/CallHost.tsx');
  const callOut = host.slice(host.indexOf('const callOut'), host.indexOf('const answer'));
  const camera = callOut.indexOf('openMedia(');
  const ring = callOut.indexOf('calls.startCall(');
  ok(camera > 0 && ring > camera, 'the camera is asked for before the other person is rung');
  const finish = host.slice(host.indexOf('const finish'), host.indexOf('const hangUp'));
  ok(/stopMedia\(localRef\.current\)/.test(finish) && /\.close\(\)/.test(finish),
     'ending a call stops every track and closes the connection');
  ok(/pagehide/.test(host) && /stopMedia/.test(host.slice(host.indexOf('pagehide') - 400)),
     'closing the page is hanging up, and the camera stops with it');
  ok(/LiveReportForm/.test(host) && /subjectId=\{current\.otherId\}/.test(host),
     'Report on a real call files the ordinary safeguarding report about the other person');
  ok(/<CallHost \/>/.test(read('components/LiveAppShell.tsx')), 'the call host is drawn once, in the signed-in shell');
}

// THE BROWSER ASKS; THE DATABASE DECIDES.
{
  const data = code('lib/live/calls.ts');
  ok(!/from\('calls'\)\s*\.\s*(insert|update|delete|upsert)/.test(data)
     && !/from\('call_signals'\)\s*\.\s*(insert|update|delete|upsert)/.test(data)
     && !/from\('church_call_settings'\)\s*\.\s*(insert|update|delete|upsert)/.test(data),
     'the data layer never writes a call, its connection details or the switch directly');
  for (const fn of ['start_call', 'answer_call', 'end_call', 'call_signal', 'request_call', 'set_church_calls']) {
    ok(data.includes(`rpc('${fn}'`), `it goes through ${fn}()`);
  }
  const shipped = ['lib', 'components', 'app'].flatMap(function walk(dir) {
    return fs.readdirSync(path.join(root, dir), { withFileTypes: true }).flatMap((e) =>
      e.isDirectory() ? walk(path.join(dir, e.name)) : /\.(t|j)sx?$/.test(e.name) ? [path.join(dir, e.name)] : []);
  });
  ok(!shipped.some((f) => /TURN_SHARED_SECRET/.test(read(f))), 'the relay secret is never named in code that reaches a browser');
}

// THE RELAY FUNCTION.
{
  const fn = code('supabase/functions/call-credentials/index.ts');
  ok(/call\.caller_id !== me\.id && call\.callee_id !== me\.id/.test(fn),
     'the relay password goes only to the caller or the person called, not to a leader reading the log');
  ok(/state !== 'ringing' && call\.state !== 'active'/.test(fn), 'and only while the call is ringing or in progress');
  ok(/randomUUID\(\)/.test(fn) && !/username = `\$\{expiry\}:\$\{me\.id\}`/.test(fn),
     'the relay user name carries a random word, never the person\'s id');
  ok(!read('supabase/functions/call-credentials/index.ts').includes(String.fromCharCode(92)),
     'it has no backslashes, which deploying it as JSON would rewrite');
}

// WHO SEES WHICH BUTTON.
{
  const admin = code('components/live/AdminPage.tsx');
  ok(/onCall=\{room === 'guides' && callsOn/.test(admin), 'a leader is offered Call on Guides only, never on Explorers');
  ok(/<LiveCallSettings \/>/.test(admin), 'the church\'s switch for calls is on the leader\'s page');
  ok(/<AskForACall \/>/.test(code('components/live/GuidePages.tsx')), 'a Guide asks for a call rather than calling a leader');
  const talk = code('components/live/TalkSurface.tsx');
  ok(/current && callsOn/.test(talk), 'the conversation offers a call only where the church has switched calls on');
}

// THE TUTORIAL.
{
  const demo = code('components/talk/DemoCall.tsx');
  ok(!/getUserMedia|openMedia|@\/lib\/live/.test(demo), 'the tutorial\'s call asks for no camera and reaches no server');
  ok(/DemoCall/.test(read('components/DemoTalkDock.tsx')), 'and the tutorial\'s conversation offers it');
}

// THE DATABASE PROOF RUNS.
ok(/a-call-stays-inside-the-lines\.sql/.test(read('scripts/fresh-install.sh')), 'the database proof runs on every fresh install');
ok(/camera=\(self\)/.test(read('next.config.mjs')) && !/camera=\*/.test(read('next.config.mjs')),
   'the camera is allowed for this site only');

console.log(bad ? `\n${bad} problem(s).` : '\nRESULT: ALL OK');
process.exit(bad ? 1 : 0);
