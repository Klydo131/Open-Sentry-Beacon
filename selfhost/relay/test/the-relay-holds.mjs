// The call relay, tested the way it is run: the real docker-compose.yml and
// turnserver.conf start a real coturn, and credentials made by the real
// supabase/functions/call-credentials/relay.ts are presented to it.
//
//   node selfhost/relay/test/the-relay-holds.mjs
//
// Linux with docker (host networking) and Playwright's Chromium. It uses a
// throwaway secret and certificate in a temporary folder, and starts nothing
// that outlasts it. The image is the pinned one unless RELAY_IMAGE says
// otherwise, and the address is the machine's first public-looking one unless
// RELAY_TEST_IP says otherwise.
//
// One thing is changed for the test and nothing else: if this machine's own
// address is in a range the real configuration refuses as a peer (a CI runner
// is usually on 10.x), that one address is allowed in the TEMPORARY copy, so
// two browsers on this machine can reach each other through the relay. The
// refusals below are checked against other addresses.

import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const here = path.join(root, 'selfhost/relay');
const require = createRequire(import.meta.url);
const ts = require('typescript');
let bad = 0;
const ok = (c, m) => { if (!c) bad++; console.log(`${c ? 'OK  ' : 'FAIL'}  ${m}`); };
const sh = (cmd, args, opts = {}) => spawnSync(cmd, args, { encoding: 'utf8', ...opts });

if (sh('docker', ['compose', 'version']).status !== 0) {
  console.error('FAIL  this test needs docker with the compose plugin');
  process.exit(1);
}

/** Is this address in a range turnserver.conf refuses as a peer? */
function refusedAsPeer(ip) {
  const [a, b] = ip.split('.').map(Number);
  return a === 0 || a === 10 || a === 127 || a >= 224 || (a === 100 && b >= 64 && b <= 127)
    || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168)
    || (a === 198 && (b === 18 || b === 19));
}
function hostIp() {
  if (process.env.RELAY_TEST_IP) return process.env.RELAY_TEST_IP;
  const all = Object.values(os.networkInterfaces()).flat().filter((i) => i && i.family === 'IPv4' && !i.internal);
  return (all.find((i) => !i.address.startsWith('172.17.')) ?? all[0]).address;
}

/** The repository's TypeScript, run as it is: transpiled to a temporary module. */
async function load(rel, dir) {
  const out = ts.transpileModule(fs.readFileSync(path.join(root, rel), 'utf8'),
    { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ES2022 } }).outputText;
  const file = path.join(dir, `${path.basename(rel, '.ts')}.mjs`);
  fs.writeFileSync(file, out);
  return import(pathToFileURL(file).href);
}

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'relay-test-'));
const ip = hostIp();
const secret = crypto.randomBytes(32).toString('hex');
const compose = (...args) => sh('docker', ['compose', ...args], { cwd: dir });
let failed = false;

try {
  fs.mkdirSync(path.join(dir, 'certs'));
  fs.copyFileSync(path.join(here, 'docker-compose.yml'), path.join(dir, 'docker-compose.yml'));
  let conf = fs.readFileSync(path.join(here, 'turnserver.conf'), 'utf8');
  if (refusedAsPeer(ip)) conf += `\nallowed-peer-ip=${ip}\n`;
  fs.writeFileSync(path.join(dir, 'turnserver.conf'), conf);
  sh('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-days', '1', '-subj', '/CN=relay.test',
    '-keyout', path.join(dir, 'certs/privkey.pem'), '-out', path.join(dir, 'certs/fullchain.pem')]);
  fs.chmodSync(path.join(dir, 'certs/privkey.pem'), 0o644);
  fs.writeFileSync(path.join(dir, '.env'),
    `RELAY_PUBLIC_IP=${ip}\nTURN_SHARED_SECRET=${secret}\nCERT_DIR=${path.join(dir, 'certs')}\n`
    + (process.env.RELAY_IMAGE ? `RELAY_IMAGE=${process.env.RELAY_IMAGE}\n` : ''), { mode: 0o600 });

  const up = compose('up', '-d');
  ok(up.status === 0, `the real compose file starts the relay${up.status === 0 ? '' : `: ${up.stderr.slice(-300)}`}`);
  let ready = false;
  for (let i = 0; i < 40 && !ready; i++) {
    ready = /Relay ports initialization done/.test(compose('logs', '--no-color').stdout);
    if (!ready) await new Promise((r) => setTimeout(r, 500));
  }
  ok(ready, 'and it finishes starting');
  const logs = () => compose('logs', '--no-color').stdout;
  ok(!logs().includes(secret), 'the shared secret is never written to the relay\'s logs');

  const relay = await load('supabase/functions/call-credentials/relay.ts', dir);
  const make = async (kind) => {
    let user = relay.relayUser(Date.now(), 600);
    if (kind === 'expired') user = `${Math.floor(Date.now() / 1000) - 60}:abcd1234`;
    return { user, pass: await relay.relayPassword(kind === 'wrong' ? `${secret}x` : secret, user) };
  };
  const image = compose('config', '--images').stdout.trim().split('\n')[0];
  const uclient = (c, extra = []) => sh('docker', ['run', '--rm', '--network', 'host', '--entrypoint', 'turnutils_uclient', image,
    '-u', c.user, '-w', c.pass, '-p', '3478', '-n', '2', ...extra, ip]);

  const good = await make('valid');
  ok(uclient(good, ['-m', '2', '-y']).status === 0, 'a password made by call-credentials is accepted by the real relay');
  ok(uclient(await make('wrong'), ['-m', '2', '-y']).status !== 0, 'a password made with a different secret is refused');
  ok(uclient(await make('expired'), ['-m', '2', '-y']).status !== 0, 'an expired password is refused');
  ok(/have expired/.test(logs()), 'and the relay says it was because it had expired');

  const control = uclient(await make('valid'), ['-e', '203.0.113.77']);
  ok(control.status === 0, 'a call leg to a public address is forwarded (the control for the refusals below)');
  for (const peer of ['10.254.254.5', '169.254.169.254', '127.0.0.1', '192.168.1.1', '172.20.0.9', '100.64.0.1']) {
    const r = uclient(await make('valid'), ['-v', '-e', peer]);
    ok(r.status !== 0 && /403/.test(r.stdout + r.stderr), `the relay refuses to forward to ${peer}, so it cannot reach this server's own network`);
  }

  // CHANGING THE SECRET without locking anybody out: with a second secret
  // set, passwords made with either are accepted; with the old one removed,
  // only the new one is.
  const next = crypto.randomBytes(32).toString('hex');
  const restart = async (env) => {
    fs.writeFileSync(path.join(dir, '.env'), env, { mode: 0o600 });
    compose('up', '-d', '--force-recreate');
    for (let i = 0; i < 40 && !/Relay ports initialization done/.test(logs()); i++) await new Promise((r) => setTimeout(r, 500));
  };
  const base = fs.readFileSync(path.join(dir, '.env'), 'utf8');
  const passwordFor = async (s2) => {
    const user = relay.relayUser(Date.now(), 600);
    return { user, pass: await relay.relayPassword(s2, user) };
  };
  await restart(`${base}TURN_SHARED_SECRET_NEXT=${next}\n`);
  ok(uclient(await passwordFor(secret), ['-m', '2', '-y']).status === 0, 'while both secrets are set, a password made with the old one still works');
  ok(uclient(await passwordFor(next), ['-m', '2', '-y']).status === 0, 'and one made with the new one works');
  await restart(base.replace(secret, next));
  ok(uclient(await passwordFor(next), ['-m', '2', '-y']).status === 0, 'once the new secret replaces the old, the new one works');
  ok(uclient(await passwordFor(secret), ['-m', '2', '-y']).status !== 0, 'and the old one no longer does');
  const c2 = await passwordFor(next);
  fs.writeFileSync(path.join(dir, 'chosen.json'), JSON.stringify(c2));

  // A real call through the relay and nothing else: two Chromium connections
  // made by lib/talk/call-engine.ts, allowed only relay routes.
  const { chromium, launchOptions } = require(path.join(root, 'tests/e2e/_playwright'));
  const engine = ts.transpileModule(fs.readFileSync(path.join(root, 'lib/talk/call-engine.ts'), 'utf8'),
    { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS } }).outputText;
  const browser = await chromium.launch({ ...launchOptions, args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] });
  try {
    const page = await browser.newPage();
    await page.route('http://localhost:4399/relay-check', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html><title>relay</title>' }));
    await page.goto('http://localhost:4399/relay-check').catch(() => {});
    await page.addScriptTag({ content: `(() => { const exports = {}; ${engine}; window.Engine = exports; })();` });
    const c = JSON.parse(fs.readFileSync(path.join(dir, 'chosen.json'), 'utf8'));
    const result = await page.evaluate(async ({ url, user, pass }) => {
      const Native = window.RTCPeerConnection;
      window.RTCPeerConnection = class extends Native {
        constructor(config) { super({ ...config, iceTransportPolicy: 'relay' }); }
      };
      const E = window.Engine;
      const servers = [{ urls: [url], username: user, credential: pass }];
      const a = E.newConnection(servers, () => {});
      const b = E.newConnection(servers, () => {});
      const ma = await E.openMedia(true);
      const mb = await E.openMedia(true);
      E.addMedia(a.pc, ma); E.addMedia(b.pc, mb);
      await E.takeAnswer(a.pc, await E.makeAnswer(b.pc, await E.makeOffer(a.pc, true)));
      for (let i = 0; i < 150 && b.pc.connectionState !== 'connected'; i++) await new Promise((r) => setTimeout(r, 100));
      await new Promise((r) => setTimeout(r, 1500));
      const stats = await b.pc.getStats();
      let bytes = 0; let pair = null; const types = new Set();
      stats.forEach((s) => {
        if (s.type === 'inbound-rtp' && s.kind === 'video') bytes += s.bytesReceived;
        if (s.type === 'candidate-pair' && s.nominated && s.state === 'succeeded') pair = s;
        if (s.type === 'local-candidate') types.add(s.candidateType);
      });
      const local = pair ? stats.get(pair.localCandidateId)?.candidateType : null;
      const connected = a.pc.connectionState === 'connected' && b.pc.connectionState === 'connected';
      E.stopMedia(ma); E.stopMedia(mb); a.pc.close(); b.pc.close();
      return { connected, bytes, local, types: [...types] };
    }, { url: `turn:${ip}:3478?transport=udp`, user: c.user, pass: c.pass });
    ok(result.connected, 'two browsers connect through the relay');
    ok(result.local === 'relay' && result.types.every((t) => t === 'relay'), `and every route they used was the relay (${result.types.join(',')})`);
    ok(result.bytes > 10_000, `picture really flows through it (${result.bytes} bytes)`);
  } finally {
    await browser.close();
  }
} catch (err) {
  failed = true;
  console.log(`FAIL  the test could not finish: ${err && err.message}`);
} finally {
  compose('down', '-t', '2', '-v');
  fs.rmSync(dir, { recursive: true, force: true });
}

console.log(failed ? '\nThe test did not finish.' : bad ? `\n${bad} problem(s).` : '\nRESULT: ALL OK');
process.exit(bad || failed ? 1 : 0);
