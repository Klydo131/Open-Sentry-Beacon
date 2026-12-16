// Relay (TURN) passwords for a call, made here so the relay's secret never
// reaches a browser. Only the caller or the person called gets one, only while
// the call rings or is in progress, and nothing is kept (docs/VIDEO-CALLS.md).
//
// Settings, all optional; without them phones connect only where they can
// reach each other directly:
//   STUN_URLS           comma-separated stun: or stuns: addresses
//   TURN_URLS           comma-separated turn: or turns: addresses
//   TURN_SHARED_SECRET  the relay's shared secret, at least 16 characters
//
// No backslashes in this file: functions are deployed as JSON.

import { createClient } from 'jsr:@supabase/supabase-js@2';
import { addressesFrom, relayPassword, relayUser } from './relay.ts';

const ALLOWED = (Deno.env.get('BEACON_ALLOWED_ORIGINS') || '')
  .split(',').map((o) => o.trim()).filter(Boolean);

function corsFor(req: Request): Record<string, string> {
  const origin = req.headers.get('Origin') || '';
  const allow = ALLOWED.length === 0 ? '*' : ALLOWED.includes(origin) ? origin : ALLOWED[0];
  return {
    'Access-Control-Allow-Origin': allow,
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Vary': 'Origin',
  };
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });

// Four hours: the longest a call stays open (close_stale_calls). A relay checks
// the expiry again whenever the phone renews its place, so a shorter password
// would cut a long call off in the middle.
const LIFETIME_SECONDS = 4 * 60 * 60;

// A person starts a call a few times a minute at most.
const WINDOW_MS = 60_000;
const PER_WINDOW = 20;
const recent = new Map<string, number[]>();

function tooMany(who: string): boolean {
  const now = Date.now();
  const mine = (recent.get(who) ?? []).filter((t) => now - t < WINDOW_MS);
  mine.push(now);
  recent.set(who, mine);
  if (recent.size > 5000) recent.clear();
  return mine.length > PER_WINDOW;
}

/** The account a sign-in token names, unverified: only used alongside getUser, which verifies it. */
function subjectOf(token: string): string {
  try {
    const part = token.split('.')[1] ?? '';
    const text = atob(part.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(part.length / 4) * 4, '='));
    const sub = (JSON.parse(text) as { sub?: unknown }).sub;
    return typeof sub === 'string' ? sub : '';
  } catch {
    return '';
  }
}

async function handle(req: Request): Promise<Response> {
  if (req.method !== 'POST') return json({ error: 'POST only' }, 405);

  const url = Deno.env.get('SUPABASE_URL');
  const anon = Deno.env.get('SUPABASE_ANON_KEY');
  if (!url || !anon) return json({ error: 'Calls are not set up.' }, 500);

  const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer /i, '').trim();
  if (!token) return json({ error: 'Sign in first.' }, 401);
  const claimed = subjectOf(token);
  if (!claimed) return json({ error: 'Sign in first.' }, 401);
  if (tooMany(claimed)) return json({ error: 'Slow down a little, then try again.' }, 429);

  const body = await req.json().catch(() => null) as { call_id?: unknown } | null;
  const callId = typeof body?.call_id === 'string' ? body.call_id : '';
  if (!/^[0-9a-f-]{36}$/i.test(callId)) return json({ error: 'Which call?' }, 400);

  // The caller's own sign-in: the database's rules decide what they may read.
  const asCaller = createClient(url, anon, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false },
  });
  const [whoAnswer, meAnswer, callAnswer] = await Promise.all([
    asCaller.auth.getUser(token),
    asCaller.from('profiles').select('id, is_approved, suspended_at').eq('id', claimed).maybeSingle(),
    asCaller.from('calls').select('id, state, caller_id, callee_id').eq('id', callId).maybeSingle(),
  ]);
  const who = whoAnswer.data;
  if (!who?.user || who.user.id !== claimed) return json({ error: 'Sign in first.' }, 401);

  const me = meAnswer.data;
  if (!me) return json({ error: 'Your account cannot make calls.' }, 403);
  if (me.suspended_at) return json({ error: 'This account is suspended.' }, 403);
  if (!me.is_approved) return json({ error: 'Your account is waiting to be approved.' }, 403);

  // In the call, and the call not over. Reading the log is not being in it.
  const call = callAnswer.data;
  if (!call || (call.caller_id !== me.id && call.callee_id !== me.id)) {
    return json({ error: 'That call is not yours.' }, 403);
  }
  if (call.state !== 'ringing' && call.state !== 'active') {
    return json({ error: 'That call has already ended.' }, 409);
  }

  const iceServers: Array<{ urls: string[]; username?: string; credential?: string }> = [];
  const stun = addressesFrom(Deno.env.get('STUN_URLS'), ['stun:', 'stuns:']);
  if (stun.length) iceServers.push({ urls: stun });

  const turn = addressesFrom(Deno.env.get('TURN_URLS'), ['turn:', 'turns:']);
  const secret = Deno.env.get('TURN_SHARED_SECRET') ?? '';
  if (turn.length && secret.length >= 16) {
    const username = relayUser(Date.now(), LIFETIME_SECONDS);
    iceServers.push({ urls: turn, username, credential: await relayPassword(secret, username) });
  }

  return json({ iceServers, relay: turn.length > 0 && secret.length >= 16 });
}

Deno.serve(async (req) => {
  const cors = corsFor(req);
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  const res = await handle(req);
  for (const [key, value] of Object.entries(cors)) res.headers.set(key, value);
  return res;
});
