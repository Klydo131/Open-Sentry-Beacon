-- A call stays inside the lines.
--
-- ---------------------------------------------------------------------------
-- Video and voice calls in the chat (docs/VIDEO-CALLS.md). Proved here,
-- against a database built from nothing, before any screen exists:
--
--   * Calls are off until a leader of the church switches them on.
--   * A Guide and their own Explorer may call each other; nobody else's.
--   * A leader who manages the church may call a Guide in it. A Guide may not
--     call a leader: they send a request, and the leaders are told.
--   * Leaders never call Explorers.
--   * Nobody under 18 is in a call without BOTH the guardian's recorded
--     consent and the church's separate switch for minors.
--   * A suspended account, or a paused pairing, cannot call.
--   * The connection details are read only by the two people in the call and
--     are gone when it ends. The call log cannot be written, changed or
--     deleted through the data API, and it outlives a deleted account.
--
-- EVERYTHING IS ROLLED BACK. Every person here is invented.
-- ---------------------------------------------------------------------------
\set ON_ERROR_STOP on
\set QUIET on
\o /dev/null

begin;
create temp table results (n serial, ok boolean, label text, got text) on commit drop;
grant all on results to authenticated, anon; grant usage on sequence results_n_seq to authenticated, anon;

insert into public.churches (id, name) values
  ('00000000-0000-0000-0000-0000000ca001', 'Call Chapel'),
  ('00000000-0000-0000-0000-0000000ca002', 'Far Chapel');
insert into auth.users (id, email)
select ('00000000-0000-0000-0000-0000000c00' || s)::uuid, 'call-' || s || '@example.test'
  from unnest(array['d1','b1','b2','a1','a2','a3','a4','d9','b9']) s;
update public.profiles p set
  full_name = 'Person ' || right(p.id::text, 2),
  church_id = case when right(p.id::text, 1) = '9' then '00000000-0000-0000-0000-0000000ca002'::uuid
                   else '00000000-0000-0000-0000-0000000ca001'::uuid end,
  role = case left(right(p.id::text, 2), 1) when 'd' then 'admin' when 'a' then 'ds' else 'dm' end::user_role,
  is_approved = true,
  -- a3 is fifteen; a4 never gave a birthday.
  birthday = case right(p.id::text, 2) when 'a3' then (current_date - interval '15 years')::date
                  when 'a4' then null
                  else (current_date - interval '30 years')::date end
 where p.id::text like '00000000-0000-0000-0000-0000000c00__';
insert into auth.mfa_factors (id, user_id, factor_type, status, created_at, updated_at)
select gen_random_uuid(), ('00000000-0000-0000-0000-0000000c00' || s)::uuid, 'totp', 'verified', now(), now()
  from unnest(array['d1','d9']) s;
insert into public.pairings (id, dm_id, ds_id, track, journey_stage) values
  ('00000000-0000-0000-0000-0000000c9001', '00000000-0000-0000-0000-0000000c00b1', '00000000-0000-0000-0000-0000000c00a1', 'digital', 'connect'),
  ('00000000-0000-0000-0000-0000000c9002', '00000000-0000-0000-0000-0000000c00b2', '00000000-0000-0000-0000-0000000c00a2', 'digital', 'connect'),
  ('00000000-0000-0000-0000-0000000c9003', '00000000-0000-0000-0000-0000000c00b1', '00000000-0000-0000-0000-0000000c00a3', 'digital', 'connect'),
  ('00000000-0000-0000-0000-0000000c9004', '00000000-0000-0000-0000-0000000c00b2', '00000000-0000-0000-0000-0000000c00a4', 'digital', 'connect');

create or replace function pg_temp.run(p_who text, p_sql text, p_expect text, p_label text)
returns void language plpgsql as $$
declare v_state text := 'ok'; v_out text; v_msg text := '';
begin
  perform set_config('request.jwt.claims', jsonb_build_object(
    'sub', '00000000-0000-0000-0000-0000000c00' || p_who, 'role', 'authenticated',
    'aal', case when left(p_who,1)='d' then 'aal2' else 'aal1' end,
    'amr', jsonb_build_array(jsonb_build_object('method', case when left(p_who,1)='d' then 'totp' else 'password' end,
           'timestamp', floor(extract(epoch from now()) - 60)::bigint)))::text, true);
  set local role authenticated;
  begin execute p_sql into v_out; exception when others then v_state := sqlstate; v_msg := sqlerrm; end;
  reset role;
  insert into results (ok, label, got)
  values ((v_state = 'ok' and coalesce(v_out,'') = p_expect) or (v_state <> 'ok' and p_expect = 'REFUSED'),
          p_label, case when v_state='ok' then coalesce(v_out,'(null)') else v_state || ' ' || left(v_msg, 90) end);
end $$;

\set CA '00000000-0000-0000-0000-0000000ca001'
\set CB '00000000-0000-0000-0000-0000000ca002'
\set D1 '00000000-0000-0000-0000-0000000c00d1'
\set B1 '00000000-0000-0000-0000-0000000c00b1'
\set B2 '00000000-0000-0000-0000-0000000c00b2'
\set A1 '00000000-0000-0000-0000-0000000c00a1'
\set A2 '00000000-0000-0000-0000-0000000c00a2'
\set A3 '00000000-0000-0000-0000-0000000c00a3'
\set A4 '00000000-0000-0000-0000-0000000c00a4'
\set B9 '00000000-0000-0000-0000-0000000c00b9'

-- OFF UNTIL A LEADER SWITCHES IT ON.
select pg_temp.run('b1', format($q$select public.start_call(%L, true) is not null$q$, :'A1'), 'REFUSED', 'Calls are off until the church switches them on');
select pg_temp.run('a1', format($q$select public.set_church_calls(%L, true, false)$q$, :'CA'), 'REFUSED', 'An Explorer cannot switch calls on');
select pg_temp.run('b1', format($q$select public.set_church_calls(%L, true, false)$q$, :'CA'), 'REFUSED', 'A Guide cannot switch calls on');
select pg_temp.run('d9', format($q$select public.set_church_calls(%L, true, false)$q$, :'CA'), 'REFUSED', 'Another church''s leader cannot switch them on');
select pg_temp.run('a1', $q$with i as (insert into public.church_call_settings (church_id, calls_on) values ('00000000-0000-0000-0000-0000000ca001', true) returning 1) select count(*) from i$q$, 'REFUSED', 'Nobody switches calls on by writing the settings row directly');
select pg_temp.run('d1', format($q$select public.set_church_calls(%L, true, false)$q$, :'CA'), 'true', 'The church''s leader switches calls on');
select pg_temp.run('a1', format($q$select calls_on from public.church_call_settings where church_id = %L$q$, :'CA'), 'true', 'Everybody in the church can see that calls are on');
select pg_temp.run('b9', format($q$select count(*) from public.church_call_settings where church_id = %L$q$, :'CA'), '0', 'Another church cannot read the setting');

-- A GUIDE AND THEIR OWN EXPLORER.
select pg_temp.run('b1', format($q$select public.start_call(%L, true) is not null$q$, :'A1'), 'true', 'A Guide calls their own Explorer');
select id as "K1" from public.calls where caller_id = :'B1' and callee_id = :'A1' \gset
select pg_temp.run('a1', $q$select count(*) from public.notifications where type = 'call'$q$, '1', 'The Explorer is told a call is coming');
select pg_temp.run('a1', format($q$select count(*) from public.calls where id = %L$q$, :'K1'), '1', 'The Explorer reads the call');
select pg_temp.run('d1', format($q$select count(*) from public.calls where id = %L$q$, :'K1'), '1', 'The church''s leader reads the call log');
select pg_temp.run('a2', format($q$select count(*) from public.calls where id = %L$q$, :'K1'), '0', 'Another Explorer does not');
select pg_temp.run('b2', format($q$select count(*) from public.calls where id = %L$q$, :'K1'), '0', 'Another Guide does not');
select pg_temp.run('b9', format($q$select count(*) from public.calls where id = %L$q$, :'K1'), '0', 'Another church does not');
select pg_temp.run('b1', format($q$select public.start_call(%L, true) is not null$q$, :'A2'), 'REFUSED', 'A Guide cannot call somebody else''s Explorer');
select pg_temp.run('a1', format($q$select public.start_call(%L, true) is not null$q$, :'B2'), 'REFUSED', 'An Explorer cannot call somebody else''s Guide');
select pg_temp.run('a1', format($q$select public.start_call(%L, false) is not null$q$, :'B1'), 'REFUSED', 'Nobody starts a second call while one is ringing');

-- THE CONNECTION DETAILS.
select pg_temp.run('b1', format($q$select public.call_signal(%L, 'offer', 'v=0 offer')$q$, :'K1'), 'true', 'The caller sends the offer');
select pg_temp.run('a1', format($q$select public.call_signal(%L, 'offer', 'v=0 offer')$q$, :'K1'), 'REFUSED', 'The person called cannot send an offer');
select pg_temp.run('a1', format($q$select public.call_signal(%L, 'answer', 'v=0 answer')$q$, :'K1'), 'REFUSED', 'Nor an answer before they pick up');
select pg_temp.run('b1', format($q$select public.call_signal(%L, 'offer', repeat('x', 30000))$q$, :'K1'), 'REFUSED', 'An oversized offer is refused');
select pg_temp.run('a1', format($q$select count(*) from public.call_signals where call_id = %L and kind = 'offer'$q$, :'K1'), '1', 'The Explorer reads the offer');
select pg_temp.run('d1', format($q$select count(*) from public.call_signals where call_id = %L$q$, :'K1'), '0', 'The leader does not read the connection details');
select pg_temp.run('a2', format($q$select count(*) from public.call_signals where call_id = %L$q$, :'K1'), '0', 'Nobody else does either');
select pg_temp.run('a1', format($q$with i as (insert into public.call_signals (call_id, from_id, to_id, kind, sdp) values (%L, auth.uid(), %L, 'answer', 'x') returning 1) select count(*) from i$q$, :'K1', :'B1'), 'REFUSED', 'Nobody writes connection details directly');

-- ANSWERING, AND THE LOG NOBODY REWRITES.
select pg_temp.run('a2', format($q$select public.answer_call(%L, true)$q$, :'K1'), 'REFUSED', 'Somebody else cannot answer the call');
select pg_temp.run('b1', format($q$select public.answer_call(%L, true)$q$, :'K1'), 'REFUSED', 'The caller cannot answer their own call');
select pg_temp.run('a1', format($q$select public.answer_call(%L, true)$q$, :'K1'), 'active', 'The Explorer picks up');
select pg_temp.run('a1', format($q$select public.call_signal(%L, 'answer', 'v=0 answer')$q$, :'K1'), 'true', 'and sends the answer');
select pg_temp.run('b1', format($q$select count(*) from public.call_signals where call_id = %L and kind = 'answer'$q$, :'K1'), '1', 'The Guide reads the answer');
select pg_temp.run('b1', format($q$with u as (update public.calls set state = 'ended' where id = %L returning 1) select count(*) from u$q$, :'K1'), 'REFUSED', 'Nobody changes the call log directly');
select pg_temp.run('d1', format($q$with d as (delete from public.calls where id = %L returning 1) select count(*) from d$q$, :'K1'), 'REFUSED', 'Not even a leader deletes a call from the log');
select pg_temp.run('b1', $q$with i as (insert into public.calls (church_id, caller_id, callee_id, kind, video) values ('00000000-0000-0000-0000-0000000ca001', auth.uid(), '00000000-0000-0000-0000-0000000c00a1', 'pairing', true) returning 1) select count(*) from i$q$, 'REFUSED', 'Nobody writes a call into the log directly');
select pg_temp.run('a2', format($q$select public.end_call(%L)$q$, :'K1'), 'REFUSED', 'Somebody else cannot end the call');
select pg_temp.run('a1', format($q$select public.end_call(%L)$q$, :'K1'), 'ended', 'Either person ends the call');
select pg_temp.run('b1', format($q$select count(*) from public.call_signals where call_id = %L$q$, :'K1'), '0', 'and the connection details are gone');
select pg_temp.run('b1', format($q$select ended_at is not null and answered_at is not null from public.calls where id = %L$q$, :'K1'), 'true', 'and the log keeps when it was answered and ended');

-- A LEADER CALLS A GUIDE; A GUIDE ASKS.
select pg_temp.run('d1', format($q$select public.start_call(%L, true) is not null$q$, :'B1'), 'true', 'A leader calls a Guide in their church');
select id as "K2" from public.calls where caller_id = :'D1' \gset
select pg_temp.run('b1', format($q$select public.answer_call(%L, false)$q$, :'K2'), 'declined', 'The Guide may decline');
select pg_temp.run('d1', format($q$select public.start_call(%L, true) is not null$q$, :'A1'), 'REFUSED', 'A leader does not call an Explorer');
select pg_temp.run('d9', format($q$select public.start_call(%L, true) is not null$q$, :'B1'), 'REFUSED', 'Another church''s leader cannot call the Guide');
select pg_temp.run('b1', format($q$select public.start_call(%L, true) is not null$q$, :'D1'), 'REFUSED', 'A Guide cannot call a leader');
select pg_temp.run('a1', format($q$select public.start_call(%L, true) is not null$q$, :'D1'), 'REFUSED', 'Nor can an Explorer');
select pg_temp.run('b1', $q$select public.request_call('Can we talk about Sunday?') is not null$q$, 'true', 'A Guide asks the leaders for a call');
select pg_temp.run('d1', $q$select count(*) from public.notifications where type = 'call_request'$q$, '1', 'and the leader is told');
select pg_temp.run('d1', $q$select count(*) from public.call_requests$q$, '1', 'The leader reads the request');
select pg_temp.run('b1', $q$select count(*) from public.call_requests$q$, '1', 'The Guide reads their own request');
select pg_temp.run('b2', $q$select count(*) from public.call_requests$q$, '0', 'Another Guide does not');
select pg_temp.run('d9', $q$select count(*) from public.call_requests$q$, '0', 'Another church''s leader does not');
select pg_temp.run('b1', $q$select public.request_call('Again') is not null$q$, 'REFUSED', 'A Guide cannot ask again straight away');
select pg_temp.run('a1', $q$select public.request_call('Hello') is not null$q$, 'REFUSED', 'An Explorer cannot ask the leaders for a call');

-- MINORS: CONSENT AND THE CHURCH'S SWITCH, BOTH.
select pg_temp.run('b1', format($q$select public.start_call(%L, true) is not null$q$, :'A3'), 'REFUSED', 'Nobody calls a minor while the church has not switched calls on for minors');
select pg_temp.run('d1', format($q$select public.set_church_calls(%L, true, true)$q$, :'CA'), 'true', 'The leader switches calls on for minors');
select pg_temp.run('b1', format($q$select public.start_call(%L, true) is not null$q$, :'A3'), 'REFUSED', 'and still nobody calls a minor without the guardian''s recorded consent');
select pg_temp.run('a3', format($q$select public.start_call(%L, true) is not null$q$, :'B1'), 'REFUSED', 'nor does the minor call out');
select pg_temp.run('b2', format($q$select public.start_call(%L, true) is not null$q$, :'A4'), 'REFUSED', 'An Explorer whose age was never recorded is called only as a minor would be');
select pg_temp.run('a4', format($q$select public.start_call(%L, true) is not null$q$, :'B2'), 'REFUSED', 'and does not call out either');
select set_config('request.jwt.claims', '', true);
update public.profiles set guardian_consent_at = now(), guardian_consent_by = :'D1', guardian_name = 'A guardian' where id = :'A3';
select pg_temp.run('b1', format($q$select public.start_call(%L, true) is not null$q$, :'A3'), 'true', 'With both, the Guide calls the minor');
select pg_temp.run('a3', $q$select minor_involved from public.calls where state = 'ringing'$q$, 'true', 'and the log marks a minor was in the call');
select id as "K3" from public.calls where callee_id = :'A3' \gset
select pg_temp.run('b1', format($q$select public.end_call(%L)$q$, :'K3'), 'missed', 'A call ended before it is answered is a missed call');

-- SUSPENDED, PAUSED, STALE.
select set_config('request.jwt.claims', '', true);
update public.profiles set suspended_at = now() where id = :'A2';
select pg_temp.run('b2', format($q$select public.start_call(%L, true) is not null$q$, :'A2'), 'REFUSED', 'Nobody calls a suspended account');
select set_config('request.jwt.claims', '', true);
update public.pairings set status = 'paused' where id = '00000000-0000-0000-0000-0000000c9003';
select pg_temp.run('b1', format($q$select public.start_call(%L, true) is not null$q$, :'A3'), 'REFUSED', 'A paused pairing cannot call');
select pg_temp.run('b1', format($q$select public.start_call(%L, false) is not null$q$, :'A1'), 'true', 'The Guide calls again, voice only');
select set_config('request.jwt.claims', '', true);
update public.calls set started_at = now() - interval '5 minutes' where caller_id = :'B1' and state = 'ringing';
select pg_temp.run('a1', format($q$select public.answer_call(id, true) from public.calls where caller_id = %L and state = 'ringing'$q$, :'B1'), 'REFUSED', 'A call that rang out cannot be picked up later');
select set_config('request.jwt.claims', '', true);
insert into public.calls (id, church_id, kind, caller_id, callee_id, video, state, started_at, answered_at)
values ('00000000-0000-0000-0000-0000000cab01', :'CB', 'leader_guide', '00000000-0000-0000-0000-0000000c00d9', :'B9', true, 'active',
        now() - interval '6 hours', now() - interval '6 hours');
insert into public.call_signals (call_id, from_id, to_id, kind, sdp)
values ('00000000-0000-0000-0000-0000000cab01', '00000000-0000-0000-0000-0000000c00d9', :'B9', 'offer', 'v=0 left behind');
select pg_temp.run('b1', format($q$select public.start_call(%L, true) is not null$q$, :'A1'), 'true', 'and does not leave anybody stuck as busy');
insert into results (ok, label, got)
select state = 'ended' and ended_at = answered_at + interval '4 hours', 'A call both phones abandoned is closed by the next call anybody makes, at the time it was given up on', state || ' ' || coalesce(ended_at::text, 'no end')
  from public.calls where id = '00000000-0000-0000-0000-0000000cab01';
insert into results (ok, label, got)
select count(*) = 0, 'and its connection details are deleted', count(*)::text
  from public.call_signals where call_id = '00000000-0000-0000-0000-0000000cab01';
insert into results (ok, label, got)
select ended_at = started_at + interval '60 seconds', 'A call that rang out is logged as ending when the ringing stopped', coalesce(ended_at - started_at, interval '0')::text
  from public.calls where caller_id = :'B1' and callee_id = :'A1' and video = false;
select pg_temp.run('b1', $q$select public.end_call(id) from public.calls where state = 'ringing'$q$, 'missed', 'The Guide hangs up');

-- TOO MANY CALLS IS NOT A CONVERSATION.
select set_config('request.jwt.claims', '', true);
insert into public.calls (church_id, pairing_id, caller_id, callee_id, kind, video, state, started_at, ended_at)
select :'CA', '00000000-0000-0000-0000-0000000c9001', :'B1', :'A1', 'pairing', true, 'missed', now() - interval '1 minute', now()
  from generate_series(1, 12);
select pg_temp.run('b1', format($q$select public.start_call(%L, true) is not null$q$, :'A1'), 'REFUSED', 'A burst of calls is held back');
select set_config('request.jwt.claims', '', true);
delete from public.calls where started_at = now() - interval '1 minute' and caller_id = :'B1';

-- THE LOG OUTLIVES THE ACCOUNT.
select set_config('request.jwt.claims', '', true);
delete from auth.users where id = :'A1';
select pg_temp.run('d1', format($q$select count(*) from public.calls where caller_id = %L and callee_id is null$q$, :'B1'), '3', 'The log stays when an account is deleted');

-- SWITCHING OFF.
select pg_temp.run('d1', format($q$select public.set_church_calls(%L, false, false)$q$, :'CA'), 'false', 'The leader switches calls off');
select pg_temp.run('d1', format($q$select public.start_call(%L, true) is not null$q$, :'B2'), 'REFUSED', 'and nobody can call');

-- THE PLUMBING.
insert into results (ok, label, got)
select count(*) = 2, 'Calls and connection details reach the phones live', count(*)::text
  from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public'
   and tablename in ('calls', 'call_signals');
insert into results (ok, label, got)
select not bool_or(has_function_privilege('anon', f, 'execute')), 'Nobody signed out can start, answer, signal, end or request a call', 'checked'
  from unnest(array['public.start_call(uuid,boolean)', 'public.answer_call(uuid,boolean)',
                    'public.call_signal(uuid,text,text)', 'public.end_call(uuid)',
                    'public.request_call(text)', 'public.set_church_calls(uuid,boolean,boolean)']) f;

\o
do $$
declare r record; failed int := 0; total int := 0;
begin
  for r in select * from results order by n loop
    total := total + 1;
    if r.ok then raise notice 'OK    %', r.label;
    else failed := failed + 1; raise notice 'FAIL  % (got: %)', r.label, r.got; end if;
  end loop;
  if total < 70 then raise exception 'only % checks ran; expected at least 70', total; end if;
  if failed > 0 then raise exception '% of % call checks failed', failed, total; end if;
  raise notice 'a call stays inside the lines: % checks hold', total;
end $$;

rollback;
