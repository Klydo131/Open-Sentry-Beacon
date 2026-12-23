// The church's own server half of its own tools: a starting point. Copy it to
// supabase/functions/church-tools/index.ts in YOUR OWN copy and fill in
// `answer`. As it stands it checks who is asking and answers nothing.
//
// Keep every one of these checks. The app only decides what is SHOWN; this
// decides what is ALLOWED.
//
// Settings, kept on the server and never in the app or in git:
//   BEACON_ALLOWED_ORIGINS   the address of your app

import { createClient } from 'jsr:@supabase/supabase-js@2';

const MAY_ASK = ['dm', 'admin', 'executive'];
const MOST_ASKED = 8_000;
const ORIGIN = (Deno.env.get('BEACON_ALLOWED_ORIGINS') || '').split(',')[0].trim();

/** Fill this in. It is given the tool and the words, and nothing about who asked. */
async function answer(_tool: string, _words: string): Promise<string> {
  throw new Error('No tool is connected yet.');
}

const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: {
    'Content-Type': 'application/json', 'Cache-Control': 'no-store', Vary: 'Origin',
    'Access-Control-Allow-Origin': ORIGIN,
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
  },
});

// A slow-down for one running copy of this function. Set a real daily limit
// with whoever provides the service behind it as well.
const recent = new Map<string, number[]>();
function tooMany(who: string): boolean {
  const now = Date.now();
  const mine = [...(recent.get(who) ?? []).filter((t) => now - t < 60_000), now];
  recent.set(who, mine);
  if (recent.size > 5000) recent.clear();
  return mine.length > 10;
}

Deno.serve(async (req) => {
  if (!ORIGIN) return reply({ error: 'Set BEACON_ALLOWED_ORIGINS first.' }, 500);
  if (req.method === 'OPTIONS') return reply({});
  if (req.method !== 'POST') return reply({ error: 'POST only' }, 405);

  // 1. Signed in, for real: the sign-in is checked, not only read.
  const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer /i, '').trim();
  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, {
    global: { headers: { Authorization: `Bearer ${token}` } }, auth: { persistSession: false },
  });
  const { data: who } = token ? await db.auth.getUser(token) : { data: null };
  if (!who?.user) return reply({ error: 'Sign in first.' }, 401);

  // 2. A Guide or a leader, approved and not suspended, read from the database.
  const { data: me } = await db.from('profiles').select('role, is_approved, suspended_at').eq('id', who.user.id).maybeSingle();
  if (!me || !me.is_approved || me.suspended_at || !MAY_ASK.includes(me.role)) return reply({ error: 'This is for Guides and leaders.' }, 403);

  // 3. Not too often, and not too much.
  if (tooMany(who.user.id)) return reply({ error: 'Slow down a little, then try again.' }, 429);
  const body = await req.json().catch(() => null) as { tool?: unknown; words?: unknown } | null;
  const tool = typeof body?.tool === 'string' && /^[a-z0-9][a-z0-9-]{0,39}$/.test(body.tool) ? body.tool : '';
  const words = typeof body?.words === 'string' ? body.words.trim() : '';
  if (!tool || !words || words.length > MOST_ASKED) return reply({ error: 'Nothing to answer.' }, 400);

  // 4. The words are not written to any log, here or in `answer`.
  try {
    return reply({ words: await answer(tool, words) });
  } catch {
    return reply({ error: 'This tool could not answer.' }, 502);
  }
});
