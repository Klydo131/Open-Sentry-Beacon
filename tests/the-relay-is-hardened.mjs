// The call relay's configuration keeps its safety settings, and keeps its
// secret out of the repository.
//
// The behaviour is proved by selfhost/relay/test/the-relay-holds.mjs, which
// starts the real relay (docker, so it runs in CI as relay.yml rather than in
// this gate). This reads what that test cannot see from outside: a secret
// accidentally committed, a container loosened, a protection dropped from the
// configuration or the guide that tells people to open the ports.
//
//   node tests/the-relay-is-hardened.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
let bad = 0;
const ok = (c, m) => { if (!c) bad++; console.log(`${c ? 'OK  ' : 'FAIL'}  ${m}`); };

const conf = read('selfhost/relay/turnserver.conf');
const lines = conf.split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#'));
const has = (l) => lines.includes(l);
const value = (key) => (lines.find((l) => l.startsWith(`${key}=`)) ?? '').slice(key.length + 1);

// NO SECRET, AND NO FIXED ACCOUNT, IN ANYTHING TRACKED.
ok(!lines.some((l) => /^static-auth-secret/.test(l)), 'turnserver.conf holds no shared secret: it is added when the container starts');
ok(!lines.some((l) => /^(user=|userdb|lt-cred-mech|no-auth|oauth|psql-|mysql-|redis-|mongo-)/.test(l)), 'and no fixed account, stored accounts or way around the passwords');
ok(has('use-auth-secret'), 'every password is a short-lived one made with the shared secret');
const env = read('selfhost/relay/.env.example');
ok(/^TURN_SHARED_SECRET=\s*$/m.test(env) && /^TURN_SHARED_SECRET_NEXT=\s*$/m.test(env), '.env.example leaves both secrets empty');
ok(/^RELAY_PUBLIC_IP=\s*$/m.test(env), 'and names no real address');

// THE RELAY CANNOT REACH THE SERVER'S OWN NETWORK.
const denied = lines.filter((l) => l.startsWith('denied-peer-ip=')).map((l) => l.slice(15));
for (const [what, start] of [['10.0.0.0/8', '10.0.0.0-'], ['172.16.0.0/12', '172.16.0.0-'], ['192.168.0.0/16', '192.168.0.0-'],
  ['loopback', '127.0.0.0-'], ['link-local and cloud metadata', '169.254.0.0-'], ['carrier-grade NAT', '100.64.0.0-'], ['IPv6 loopback', '::1'],
  ['IPv6 private', 'fc00::-'], ['IPv6 link-local', 'fe80::-']]) {
  ok(denied.some((d) => d.startsWith(start)), `the relay refuses to forward to ${what}`);
}
ok(!lines.some((l) => l.startsWith('allowed-peer-ip')), 'and nothing is allowed back in');
ok(has('no-multicast-peers') && has('no-loopback-peers'), 'multicast and loopback peers are refused');

// WHAT IT OFFERS IS KEPT SMALL.
ok(has('no-cli'), 'it has no command console');
ok(has('no-tcp-relay'), 'it relays UDP only');
ok(has('fingerprint'), 'its messages carry the integrity fingerprint');
ok(has('no-tlsv1') && has('no-tlsv1_1'), 'old TLS versions are switched off');
ok(!lines.includes('no-stdout-log') && value('log-file') === 'stdout', 'it logs to the console only, where docker keeps a few small files');
const [lo, hi] = [Number(value('min-port')), Number(value('max-port'))];
ok(lo >= 1024 && hi > lo && hi - lo <= 1000, `the range of ports it opens is small (${lo}-${hi})`);

// A RELAY COSTS BANDWIDTH, SO IT HAS LIMITS.
for (const key of ['user-quota', 'total-quota', 'max-bps', 'bps-capacity']) {
  ok(Number(value(key)) > 0, `${key} is set`);
}

// THE CONTAINER IS KEPT TIGHT, AND THE IMAGE IS PINNED.
const compose = read('selfhost/relay/docker-compose.yml').replace(/^\s*#.*$/gm, '');
ok(/image: \$\{RELAY_IMAGE:-ghcr\.io\/coturn\/coturn:[\d.]+@sha256:[0-9a-f]{64}\}/.test(compose), 'the image is the coturn project\'s own, pinned by digest');
ok(/read_only: true/.test(compose) && /cap_drop: \[ALL\]/.test(compose) && /no-new-privileges:true/.test(compose), 'the container is read-only, drops every capability and cannot gain more');
ok(!/privileged:|cap_add: \[(?!NET_BIND_SERVICE\])/.test(compose), 'and adds back only the one coturn will not start without');
ok(/max-size:/.test(compose) && /max-file:/.test(compose), 'its logs are capped');
ok(!/static-auth-secret=[A-Za-z0-9]/.test(compose), 'the compose file holds no secret');

// THE GUIDE TELLS PEOPLE TO OPEN EXACTLY WHAT THE CONFIGURATION USES.
const guide = read('docs/SELF-HOSTED-RELAY.md');
ok(guide.includes(`${lo}-${hi}`) && guide.includes(value('listening-port')) && guide.includes(value('tls-listening-port')),
  'docs/SELF-HOSTED-RELAY.md names the same ports as the configuration');
ok(/relay\.yml/.test(read('docs/SELF-HOSTED-RELAY.md')) || /the-relay-holds\.mjs/.test(guide), 'and says where the relay is tested');
ok(fs.existsSync(path.join(root, '.github/workflows/relay.yml')) && /the-relay-holds\.mjs/.test(read('.github/workflows/relay.yml')),
  'the live test runs in CI whenever the relay, the function or the engine changes');

console.log(bad ? `\n${bad} problem(s).` : '\nRESULT: ALL OK');
process.exit(bad ? 1 : 0);
