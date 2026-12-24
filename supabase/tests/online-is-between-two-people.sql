-- Online is between two people.
--
-- "Typing", "Online" and "Last online" reach the other person in an active
-- conversation, when both show theirs, and nobody else; only the latest time is
-- kept; hiding it deletes it; anybody not known to be an adult is hidden until
-- they choose. EVERYTHING IS ROLLED BACK. Every person here is invented.
\set ON_ERROR_STOP on
\set QUIET on
\o /dev/null

begin;
create temp table results (n serial, ok boolean, label text, got text) on commit drop;
grant all on results to authenticated, anon; grant usage on sequence results_n_seq to authenticated, anon;

insert into public.churches (id, name) values ('00000000-0000-0000-0000-0000000ea001', 'Near Chapel');
insert into auth.users (id, email)
select ('00000000-0000-0000-0000-0000000e00' || s)::uuid, 'near-' || s || '@example.test'
  from unnest(array['d1','b1','b2','a1','a2','a3','a4']) s;
update public.profiles p set
  full_name = 'Person ' || right(p.id::text, 2),
  church_id = '00000000-0000-0000-0000-0000000ea001',
  role = case left(right(p.id::text, 2), 1) when 'd' then 'admin' when 'a' then 'ds' else 'dm' end::user_role,
  is_approved = true,
  -- a3 is fifteen; a4 never gave a birthday.
  birthday = case right(p.id::text, 2) when 'a3' then (current_date - interval '15 years')::date
                  when 'a4' then null else (current_date - interval '30 years')::date end
 where p.id::text like '00000000-0000-0000-0000-0000000e00__';
insert into auth.mfa_factors (id, user_id, factor_type, status, created_at, updated_at)
values (gen_random_uuid(), '00000000-0000-0000-0000-0000000e00d1', 'totp', 'verified', now(), now());
insert into public.pairings (id, dm_id, ds_id, track, journey_stage)
select ('00000000-0000-0000-0000-0000000e900' || n)::uuid, ('00000000-0000-0000-0000-0000000e00' || g)::uuid,
       ('00000000-0000-0000-0000-0000000e00a' || n)::uuid, 'digital', 'connect'
  from (values (1, 'b1'), (2, 'b2'), (3, 'b1'), (4, 'b2')) v(n, g);

create or replace function pg_temp.run(p_who text, p_sql text, p_expect text, p_label text)
returns void language plpgsql as $$
declare v_state text := 'ok'; v_out text; v_msg text := '';
begin
  perform set_config('request.jwt.claims', jsonb_build_object(
    'sub', '00000000-0000-0000-0000-0000000e00' || p_who, 'role', 'authenticated', 'aal', 'aal2')::text, true);
  execute 'set local role authenticated';
  begin execute p_sql into v_out; exception when others then v_state := 'REFUSED'; v_msg := sqlerrm; end;
  execute 'reset role';
  insert into results (ok, label, got)
  values (coalesce(case when p_expect = 'REFUSED' then v_state = 'REFUSED' and v_msg ~* 'not yours|not signed in|permission denied'
                        else v_state = 'ok' and v_out is not distinct from nullif(p_expect, 'NULL') end, false),
          p_label, coalesce(v_out, v_state || ' ' || v_msg));
end $$;
\set P1 '\'00000000-0000-0000-0000-0000000e9001\''
\set P2 '\'00000000-0000-0000-0000-0000000e9002\''
\set P3 '\'00000000-0000-0000-0000-0000000e9003\''
\set P4 '\'00000000-0000-0000-0000-0000000e9004\''

-- THE TWO OF THEM.
select pg_temp.run('b1', format('select public.talk_pulse(%L) ? ''online''', :P1), 'false', 'Before the Explorer has ever been here, nothing is said about them');
select pg_temp.run('a1', format('select public.talk_pulse(%L)->>''online''', :P1), 'true', 'The Explorer sees that their Guide is online');
select pg_temp.run('b1', format('select public.talk_pulse(%L)->>''online''', :P1), 'true', 'and the Guide sees the Explorer');
select pg_temp.run('b1', format('select public.talk_pulse(%L)->>''typing''', :P1), 'false', 'who is not typing');
select pg_temp.run('a1', format('select public.talk_pulse(%L, true)->>''shown''', :P1), 'true', 'The Explorer types');
select pg_temp.run('b1', format('select public.talk_pulse(%L)->>''typing''', :P1), 'true', 'and their Guide sees it');
select pg_temp.run('a1', 'select public.talk_pulse()->>''shown''', 'true', 'Another screen of theirs says they are here');
select pg_temp.run('b1', format('select public.talk_pulse(%L)->>''typing''', :P1), 'true', 'and the typing is still seen');
select pg_temp.run('a1', format('select public.talk_pulse(%L, false)->>''shown''', :P1), 'true', 'They stop');
select pg_temp.run('b1', format('select public.talk_pulse(%L)->>''typing''', :P1), 'false', 'and it goes');

-- SOMEBODY KNOWN TO BE UNDER 18 is hidden, and not asked.
select pg_temp.run('a3', format('select public.talk_pulse(%L)::text', :P3), '{"ask": false, "shown": false}', 'A fifteen-year-old is hidden, and is not asked');

-- TYPING STAYS IN ITS OWN CONVERSATION. The same Guide, two Explorers.
select pg_temp.run('a3', 'select public.show_when_online(true)', 'true', 'A young person may choose to show theirs');
select pg_temp.run('b1', format('select public.talk_pulse(%L, true)->>''shown''', :P1), 'true', 'The Guide types to one Explorer');
select pg_temp.run('a3', format('select public.talk_pulse(%L)->>''typing''', :P3), 'false', 'and the other is not told');
select pg_temp.run('a1', format('select public.talk_pulse(%L)->>''typing''', :P1), 'true', 'only the one written to');

-- OLD TIMES, AND ROUNDED ONES.
select set_config('request.jwt.claims', '', true);
update public.last_online set seen_at = '2026-01-01 10:03:27+00'::timestamptz + (date_trunc('day', now()) - '2026-01-01 00:00+00') - interval '2 days', typing_at = now() - interval '9 seconds', typing_in = :P1::uuid
 where person_id = '00000000-0000-0000-0000-0000000e00b1';
select pg_temp.run('a1', format('select public.talk_pulse(%L)->>''online''', :P1), 'false', 'Two days later they are not online');
select pg_temp.run('a1', format('select public.talk_pulse(%L)->>''typing''', :P1), 'false', 'typing runs out after eight seconds');
select pg_temp.run('a1', format('select extract(minute from (public.talk_pulse(%L)->>''seen'')::timestamptz)::int || '':'' || extract(second from (public.talk_pulse(%L)->>''seen'')::timestamptz)::int', :P1, :P1), '0:0', 'and the time is rounded to five minutes');
select set_config('request.jwt.claims', '', true);
update public.last_online set seen_at = now() - interval '31 days' where person_id = '00000000-0000-0000-0000-0000000e00b1';
select pg_temp.run('a1', format('select public.talk_pulse(%L) ? ''seen''', :P1), 'false', 'After thirty days no time is given');

-- BOTH, OR NEITHER.
select pg_temp.run('b1', format('select public.talk_pulse(%L)->>''online''', :P1), 'true', 'The Guide is back');
select pg_temp.run('a1', 'select public.show_when_online(false)', 'false', 'The Explorer hides theirs');
select pg_temp.run('b1', format('select public.talk_pulse(%L)::text', :P1), '{"shown": true}', 'and the Guide is told nothing, not even that');
select pg_temp.run('a1', format('select public.talk_pulse(%L, true)::text', :P1), '{"ask": false, "shown": false}', 'nor does the Explorer see the Guide');
select set_config('request.jwt.claims', '', true);
insert into results (ok, label, got)
select seen_at is null and typing_in is null and typing_at is null, 'Hiding deletes the time that was kept, and typing writes none', row(o.*)::text
  from public.last_online o where person_id = '00000000-0000-0000-0000-0000000e00a1';

-- OFF UNTIL CHOSEN.
select pg_temp.run('a4', format('select public.talk_pulse(%L)->>''shown''', :P4), 'false', 'Somebody who gave no birthday is hidden until they choose');
select pg_temp.run('b2', format('select public.talk_pulse(%L) ? ''online''', :P4), 'false', 'and their Guide sees nothing');
select pg_temp.run('a4', format('select public.talk_pulse(%L)->>''ask''', :P4), 'true', 'They may be asked once');
select pg_temp.run('a4', 'select public.show_when_online(false)', 'false', 'They say no');
select pg_temp.run('a4', format('select public.talk_pulse(%L)->>''ask''', :P4), 'false', 'and are not asked again');
select pg_temp.run('a4', 'select public.my_last_online()->>''shown''', 'false', 'and Settings says so');
select pg_temp.run('a3', 'select public.show_when_online(null)', 'false', 'No answer means hidden');

-- NOBODY ELSE.
select pg_temp.run('b2', format('select public.talk_pulse(%L)', :P1), 'REFUSED', 'Another Guide cannot ask about this conversation');
select pg_temp.run('a2', format('select public.talk_pulse(%L, true)', :P1), 'REFUSED', 'nor can another Explorer type into it');
select pg_temp.run('d1', format('select public.talk_pulse(%L)', :P1), 'REFUSED', 'nor can a Director');
select pg_temp.run('d1', 'select count(*) from public.last_online', 'REFUSED', 'A Director cannot read the table');
select pg_temp.run('b1', 'select count(*) from public.last_online', 'REFUSED', 'nor can a Guide');
select pg_temp.run('a1', 'update public.last_online set shown = true returning 1', 'REFUSED', 'and nobody writes to it directly');
select pg_temp.run('a1', format('select private.shows_when_online(%L)', '00000000-0000-0000-0000-0000000e00b1'), 'REFUSED', 'nor asks whether somebody is hiding');
select set_config('request.jwt.claims', '', true);
update public.pairings set status = 'paused' where id = :P2::uuid;
select pg_temp.run('b2', format('select public.talk_pulse(%L)', :P2), 'REFUSED', 'A conversation that is not active tells nobody anything');
select set_config('request.jwt.claims', '', true);
update public.profiles set suspended_at = now() where id = '00000000-0000-0000-0000-0000000e00b1';
select pg_temp.run('b1', format('select public.talk_pulse(%L)', :P3), 'REFUSED', 'A suspended account is refused');
select pg_temp.run('a3', 'select public.show_when_online(true)', 'true', 'and somebody across from them');
select pg_temp.run('a3', format('select public.talk_pulse(%L) ? ''online''', :P3), 'false', 'is not told when they were last here');
insert into results (ok, label, got)
select not bool_or(has_function_privilege('anon', f, 'execute')), 'Nobody signed out can call any of it', 'checked'
  from unnest(array['public.talk_pulse(uuid,boolean)', 'public.show_when_online(boolean)', 'public.my_last_online()']) f;
insert into results (ok, label, got)
select count(*) = 0, 'and it is never broadcast', count(*)::text from pg_publication_tables where tablename = 'last_online';
select set_config('request.jwt.claims', '', true);
delete from auth.users where id = '00000000-0000-0000-0000-0000000e00a3';
insert into results (ok, label, got)
select count(*) = 0, 'It goes with the account', count(*)::text from public.last_online where person_id = '00000000-0000-0000-0000-0000000e00a3';

\o
do $$
declare r record; failed int := 0; total int := 0;
begin
  for r in select * from results order by n loop
    total := total + 1;
    if r.ok then raise notice 'OK    %', r.label;
    else failed := failed + 1; raise notice 'FAIL  % (got: %)', r.label, r.got; end if;
  end loop;
  if total < 45 then raise exception 'only % checks ran; expected at least 45', total; end if;
  if failed > 0 then raise exception '% of % online checks failed', failed, total; end if;
  raise notice 'online is between two people: % checks hold', total;
end $$;

rollback;
