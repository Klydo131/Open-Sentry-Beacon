// How a church's own tool asks the church's own server: one function in the
// church's own backend, called `church-tools`, reached with the person's own
// sign-in. No key is ever in the app, and no other address is contacted: the
// security policy (next.config.mjs) would refuse one.

import { IS_LIVE } from '@/lib/mode';
import { supabase } from '@/lib/supabase/client';
import { ID } from './contract';

export const MOST_ASKED = 8_000;
export const MOST_ANSWERED = 40_000;

export async function askChurch(tool: string, words: string): Promise<string> {
  const text = words.trim();
  if (!ID.test(tool)) throw new Error('This tool is not set up properly.');
  if (!text) throw new Error('Write something first.');
  if (text.length > MOST_ASKED) throw new Error('That is too long. Try a shorter piece.');
  const client = IS_LIVE ? supabase() : null;
  if (!client) throw new Error('This tool works once your church is connected.');
  const { data, error } = await client.functions.invoke('church-tools', { body: { tool, words: text } });
  if (error) throw new Error('Your church’s server did not answer. Try again in a moment.');
  const answer = (data as { words?: unknown } | null)?.words;
  if (typeof answer !== 'string') throw new Error('Your church’s server gave no answer.');
  return answer.slice(0, MOST_ANSWERED);
}
