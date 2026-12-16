// A call stays inside the lines: the app half.
//
// The database half (who may call whom, the switch, minors, the log) is
// supabase/tests/a-call-stays-inside-the-lines.sql; the screen and the engine
// in a browser are tests/e2e/a-call-keeps-report-away-from-hang-up.js. This
// runs the relay password and the engine's pure parts for real, and holds the
// few invariants nothing can observe without a backend.
//
//   node tests/a-call-stays-inside-the-lines.mjs
import fs from 'node:fs';
import path from 'node:path';
import { createHmac } from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
const code = (p) => read(p).replace(/^\s*\/\/[^\n]*$/gm, '').replace(/\{\/\*[\s\S]*?\*\/\}/g, '');
let bad = 0;
const ok = (c, m) => { if (!c) bad++; console.log(`${c ? 'OK  ' : 'FAIL'}  ${m}`); };

// Type stripping is on by default from Node 22.18 and behind a flag before.
async function load(p) {
  try {
    return await import(pathToFileURL(path.join(root, p)).href);
  } catch (err) {
    console.log(`FAIL  could not load ${p} on ${process.version}: ${err.message}`);
    process.exit(1);
  }
}

// THE RELAY PASSWORD, run.
{
  const relay = await load('supabase/functions/call-credentials/relay.ts');
  const user = '1765900000:ab12cd34';
  const secret = 'an-invented-secret-for-this-test';
  ok(await relay.relayPassword(secret, user) === createHmac('sha1', secret).update(user).digest('base64'),
     'the relay password is base64(HMAC-SHA1(secret, user name)), the form coturn checks');
  ok(await relay.relayPassword(secret, user) !== await relay.relayPassword(`${secret}x`, user),
     'and a different secret gives a different password');
  const name = relay.relayUser(1_000_000_000_000, 14_400);
  ok(/^1000014400:[0-9a-f]{8}$/.test(name), `the user name is the expiry and a random word (${name})`);
  ok(relay.relayUser(0, 1) !== relay.relayUser(0, 1), 'and the word differs every time, so it names nobody');
  ok(JSON.stringify(relay.addressesFrom(' turn:relay.example.org:3478 , http://evil.example, turns:relay.example.org:5349,stun:x', ['turn:', 'turns:']))
     === JSON.stringify(['turn:relay.example.org:3478', 'turns:relay.example.org:5349']),
     'only turn: and turns: addresses from the setting are handed out');
  ok(relay.addressesFrom(undefined, ['stun:']).length === 0, 'an unset setting hands out nothing');
}

// THE ENGINE'S PURE PARTS, run.
{
  const engine = await load('lib/talk/call-engine.ts');
  ok([0, 245_000, 3_723_000].map(engine.callClock).join(' ') === '0:00 4:05 1:02:03', 'the call clock reads 0:00, 4:05, 1:02:03');
  ok(/blocked/.test(engine.mediaProblem({ name: 'NotAllowedError' })), 'a refused camera is explained as blocked, with what to do');
  ok(/No camera/.test(engine.mediaProblem({ name: 'NotFoundError' })), 'a missing camera is said plainly');
  ok(/Another app/.test(engine.mediaProblem({ name: 'NotReadableError' })), 'a camera in use elsewhere is said plainly');
}

// INVARIANTS NOTHING HERE CAN OBSERVE WITHOUT A BACKEND.
{
  const host = code('components/live/CallHost.tsx');
  const callOut = host.slice(host.indexOf('const callOut'), host.indexOf('const answer'));
  ok(callOut.indexOf('openMedia(') > 0 && callOut.indexOf('openMedia(') < callOut.indexOf('calls.startCall('),
     'the camera is asked for before anybody is rung, so a blocked camera never rings the other phone');
  ok(/window\.removeEventListener\('pagehide', leave\);\s*leave\(\);/.test(host),
     'the host hangs up when it goes away, as well as when the page does');
  ok(/<LiveCalls \/>/.test(read('app/layout.tsx')), 'calls live above the routes, so moving between pages keeps the call');
  for (const f of ['components/live/LiveCalls.tsx', 'lib/live/call-bus.ts']) {
    ok(!/from '@\/lib\/live\/(data|calls)'/.test(code(f)), `${f} pulls in no data layer, so it adds nothing to every page's first load`);
  }

  const data = code('lib/live/calls.ts');
  ok(!/from\('(calls|call_signals|church_call_settings|call_requests)'\)\s*\.\s*(insert|update|delete|upsert)/.test(data),
     'the browser never writes a call, its connection details, the switch or a request directly');
  const shipped = ['lib', 'components', 'app'].flatMap(function walk(dir) {
    return fs.readdirSync(path.join(root, dir), { withFileTypes: true }).flatMap((e) =>
      e.isDirectory() ? walk(path.join(dir, e.name)) : /\.(t|j)sx?$/.test(e.name) ? [path.join(dir, e.name)] : []);
  });
  ok(!shipped.some((f) => /TURN_SHARED_SECRET/.test(read(f))), 'the relay secret is never named in code that reaches a browser');

  const fn = code('supabase/functions/call-credentials/index.ts');
  ok(/call\.caller_id !== me\.id && call\.callee_id !== me\.id/.test(fn) && /state !== 'ringing' && call\.state !== 'active'/.test(fn),
     'a relay password goes only to somebody in a call that is ringing or in progress, never to a leader reading the log');
  for (const f of ['index.ts', 'relay.ts']) {
    ok(!read(`supabase/functions/call-credentials/${f}`).includes(String.fromCharCode(92)), `call-credentials/${f} has no backslashes, which deploying as JSON would rewrite`);
  }

  ok(/onCall=\{room === 'guides' && callsOn/.test(code('components/live/AdminPage.tsx')), 'a leader is offered Call on Guides only, never on Explorers');
  ok(!/getUserMedia|openMedia|@\/lib\/live/.test(code('components/talk/DemoCall.tsx')), 'the tutorial\'s call asks for no camera and reaches no server');
  ok(/a-call-stays-inside-the-lines\.sql/.test(read('scripts/fresh-install.sh')), 'the database proof runs on every fresh install');
  const headers = read('next.config.mjs');
  ok(/camera=\(self\)/.test(headers) && !/camera=\*/.test(headers), 'the camera is allowed for this site only, never for a frame');
}

console.log(bad ? `\n${bad} problem(s).` : '\nRESULT: ALL OK');
process.exit(bad ? 1 : 0);
