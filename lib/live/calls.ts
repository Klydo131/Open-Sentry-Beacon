'use client';

// Calls, as the browser reaches them (docs/VIDEO-CALLS.md).
//
// Every rule -- who may call whom, the church's switch, minors, busy, too many
// -- is in the database (supabase/migrations/20261216120000_...). Nothing here
// decides anything; it asks, and passes on the database's own sentence when it
// says no.
//
// A DATABASE WITHOUT CALLS YET is not a fault. The app and the database are
// updated separately (lib/live/not-yet.ts), so a church whose database has not
// had the migration simply sees no call buttons.

import { db, myChurch } from '@/lib/live/data';
import { supabase } from '@/lib/supabase/client';
import { isMissingFromDatabase } from '@/lib/live/not-yet';

export type CallState = 'ringing' | 'active' | 'ended' | 'missed' | 'declined';

export interface CallRow {
  id: string;
  church_id: string;
  pairing_id: string | null;
  kind: 'pairing' | 'leader_guide';
  caller_id: string | null;
  callee_id: string | null;
  video: boolean;
  minor_involved: boolean;
  state: CallState;
  started_at: string;
  answered_at: string | null;
  ended_at: string | null;
}

export interface CallSettings {
  /** False when this database has no calls at all yet. */
  available: boolean;
  on: boolean;
  minors: boolean;
}

/** How long a call rings before it counts as missed. The database uses the same minute. */
export const RING_MS = 60_000;

const CALL_COLUMNS = 'id, church_id, pairing_id, kind, caller_id, callee_id, video, minor_involved, state, started_at, answered_at, ended_at';

function fail(error: { message?: string } | null, fallback: string): never {
  throw new Error(error?.message || fallback);
}

/** Whether this church has switched calls on. Never throws: no answer means no calls. */
export async function callSettings(churchId: string | null | undefined): Promise<CallSettings> {
  const client = supabase();
  if (!client || !churchId) return { available: false, on: false, minors: false };
  const { data, error } = await client
    .from('church_call_settings')
    .select('calls_on, minors_on')
    .eq('church_id', churchId)
    .maybeSingle();
  if (error) return { available: !isMissingFromDatabase(error), on: false, minors: false };
  return { available: true, on: Boolean(data?.calls_on), minors: Boolean(data?.minors_on) };
}

/** The signed-in person's own church's setting. */
export async function myCallSettings(): Promise<CallSettings & { churchId: string | null }> {
  try {
    const church = await myChurch();
    return { ...(await callSettings(church?.id)), churchId: church?.id ?? null };
  } catch {
    return { available: false, on: false, minors: false, churchId: null };
  }
}

/** A leader switches calls on or off, and separately on for minors. */
export async function setChurchCalls(churchId: string, on: boolean, minors: boolean): Promise<void> {
  const { error } = await db().rpc('set_church_calls', { p_church: churchId, p_on: on, p_minors: minors });
  if (error) fail(error, 'Could not change the call setting.');
}

export async function startCall(calleeId: string, video: boolean): Promise<string> {
  const { data, error } = await db().rpc('start_call', { p_callee: calleeId, p_video: video });
  if (error) fail(error, 'The call could not be started.');
  return String(data ?? '');
}

export async function answerCall(callId: string, accept: boolean): Promise<CallState> {
  const { data, error } = await db().rpc('answer_call', { p_call: callId, p_accept: accept });
  if (error) fail(error, 'The call could not be answered.');
  return data as CallState;
}

/** Hang up. Never throws: a phone that cannot reach the server still stops its camera. */
export async function endCall(callId: string): Promise<void> {
  try { await db().rpc('end_call', { p_call: callId }); } catch { /* the database closes it within the hour */ }
}

export async function sendSignal(callId: string, kind: 'offer' | 'answer', sdp: string): Promise<void> {
  const { error } = await db().rpc('call_signal', { p_call: callId, p_kind: kind, p_sdp: sdp });
  if (error) fail(error, 'The call could not connect.');
}

export async function readSignal(callId: string, kind: 'offer' | 'answer'): Promise<string | null> {
  const { data, error } = await db()
    .from('call_signals')
    .select('sdp')
    .eq('call_id', callId)
    .eq('kind', kind)
    .maybeSingle();
  if (error) return null;
  return (data?.sdp as string | undefined) ?? null;
}

export async function readCall(callId: string): Promise<CallRow | null> {
  const { data, error } = await db().from('calls').select(CALL_COLUMNS).eq('id', callId).maybeSingle();
  if (error) return null;
  return (data as CallRow | null) ?? null;
}

/** A call ringing for me now, if there is one: for a phone that opened the app mid-ring. */
export async function ringingForMe(myId: string): Promise<CallRow | null> {
  const client = supabase();
  if (!client || !myId) return null;
  const since = new Date(Date.now() - RING_MS).toISOString();
  const { data, error } = await client
    .from('calls')
    .select(CALL_COLUMNS)
    .eq('callee_id', myId)
    .eq('state', 'ringing')
    .gte('started_at', since)
    .order('started_at', { ascending: false })
    .limit(1);
  if (error || !data?.length) return null;
  return data[0] as CallRow;
}

/** A Guide asks the church's leaders to call them. */
export async function requestCall(note: string): Promise<void> {
  const { error } = await db().rpc('request_call', { p_note: note });
  if (error) fail(error, 'The request could not be sent.');
}

/**
 * The addresses the phone may use to reach the other one, with a relay
 * password when the church has a relay. An empty list still lets two phones
 * that can see each other connect, so a failure here is not the end of a call.
 */
export async function iceServers(callId: string): Promise<RTCIceServer[]> {
  try {
    const { data, error } = await db().functions.invoke('call-credentials', { body: { call_id: callId } });
    if (error) return [];
    const list = (data as { iceServers?: unknown } | null)?.iceServers;
    return Array.isArray(list) ? (list as RTCIceServer[]) : [];
  } catch {
    return [];
  }
}

/**
 * Watch one call: its row (answered, declined, ended) and its connection
 * details. Realtime applies the read rules per person, so only the two people
 * in it hear either.
 */
export function watchCall(callId: string, onChange: () => void): () => void {
  const client = supabase();
  if (!client) return () => {};
  const channel = client
    .channel(`call:${callId}:${Math.random().toString(36).slice(2)}`)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'calls', filter: `id=eq.${callId}` }, onChange)
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'call_signals', filter: `call_id=eq.${callId}` }, onChange)
    .subscribe();
  return () => { client.removeChannel(channel); };
}

/** Hear a call ringing for me. */
export function watchIncoming(myId: string, onChange: () => void): () => void {
  const client = supabase();
  if (!client || !myId) return () => {};
  const channel = client
    .channel(`calls-for:${myId}:${Math.random().toString(36).slice(2)}`)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'calls', filter: `callee_id=eq.${myId}` }, onChange)
    .subscribe();
  return () => { client.removeChannel(channel); };
}
