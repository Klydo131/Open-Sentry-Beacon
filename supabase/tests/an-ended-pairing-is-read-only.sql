-- An ended pairing can be read, and nothing new can be put in it; a file row
-- names only a file of its own author's; a leader removes a post's files in
-- their own church and nowhere else; and one person cannot fill the store in a
-- day. EVERYTHING IS ROLLED BACK. Every person here is invented.
\set ON_ERROR_STOP on
\set QUIET on
\o /dev/null

begin;
create temp table results (n serial, ok boolean, label text, got text) on commit drop;
grant all on results to authenticated; grant usage on sequence results_n_seq to authenticated;

insert into public.churches (id, name) values
  ('00000000-0000-0000-0000-0000000fa001', 'East Chapel'), ('00000000-0000-0000-0000-0000000fa002', 'West Chapel');
insert into auth.users (id, email)
select ('00000000-0000-0000-0000-0000000f00' || s)::uuid, 'ended-' || s || '@example.test'
  from unnest(array['d1','b1','b2','a1','a2','d9']) s;
update public.profiles p set
  full_name = 'Person ' || right(p.id::text, 2),
  church_id = case when right(p.id::text, 2) = 'd9' then '00000000-0000-0000-0000-0000000fa002' else '00000000-0000-0000-0000-0000000fa001' end::uuid,
  role = case left(right(p.id::text, 2), 1) when 'd' then 'admin' when 'a' then 'ds' else 'dm' end::user_role,
  is_approved = true, birthday = (current_date - interval '30 years')::date
 where p.id::text like '00000000-0000-0000-0000-0000000f00__';
insert into auth.mfa_factors (id, user_id, factor_type, status, created_at, updated_at)
select gen_random_uuid(), ('00000000-0000-0000-0000-0000000f00' || s)::uuid, 'totp', 'verified', now(), now() from unnest(array['d1','d9']) s;
-- 1 stays; 2 will end.
insert into public.pairings (id, dm_id, ds_id, track, journey_stage) values
  ('00000000-0000-0000-0000-0000000f9001', '00000000-0000-0000-0000-0000000f00b1', '00000000-0000-0000-0000-0000000f00a1', 'digital', 'connect'),
  ('00000000-0000-0000-0000-0000000f9002', '00000000-0000-0000-0000-0000000f00b1', '00000000-0000-0000-0000-0000000f00a2', 'digital', 'connect');
insert into public.messages (id, pairing_id, sender_id, body) values
  ('00000000-0000-0000-0000-0000000f8001', '00000000-0000-0000-0000-0000000f9002', '00000000-0000-0000-0000-0000000f00b1', 'Said while walking'),
  ('00000000-0000-0000-0000-0000000f8002', '00000000-0000-0000-0000-0000000f9002', '00000000-0000-0000-0000-0000000f00a2', 'Answered while walking'),
  ('00000000-0000-0000-0000-0000000f8003', '00000000-0000-0000-0000-0000000f9002', '00000000-0000-0000-0000-0000000f00b1', 'To take back');
insert into public.lesson_series (id, church_id, author_id, title, is_published) values
  ('00000000-0000-0000-0000-0000000f7001', '00000000-0000-0000-0000-0000000fa001', '00000000-0000-0000-0000-0000000f00b1', 'A series', true);
insert into public.lessons (id, church_id, author_id, series_id, title, body) values
  ('00000000-0000-0000-0000-0000000f7002', '00000000-0000-0000-0000-0000000fa001', '00000000-0000-0000-0000-0000000f00b1', '00000000-0000-0000-0000-0000000f7001', 'A lesson', 'Words');
insert into public.announcements (id, church_id, author_id, title, body, icon, when_text) values
  ('00000000-0000-0000-0000-0000000f6001', '00000000-0000-0000-0000-0000000fa001', '00000000-0000-0000-0000-0000000f00b1', 'A notice', '', '', ''),
  ('00000000-0000-0000-0000-0000000f6002', '00000000-0000-0000-0000-0000000fa002', '00000000-0000-0000-0000-0000000f00d9', 'A notice', '', '', '');
insert into storage.buckets (id, name) values ('pairing-media', 'pairing-media'), ('post-media', 'post-media') on conflict do nothing;
insert into storage.objects (bucket_id, name, owner) values
  ('post-media', '00000000-0000-0000-0000-0000000fa001/00000000-0000-0000-0000-0000000f6001/00000000-0000-4000-8000-000000000001.jpg', '00000000-0000-0000-0000-0000000f00b1'),
  ('post-media', '00000000-0000-0000-0000-0000000fa001/00000000-0000-0000-0000-0000000f6001/00000000-0000-4000-8000-000000000002.jpg', '00000000-0000-0000-0000-0000000f00b1');
insert into public.post_media (church_id, announcement_id, owner_id, path, mime, kind, size, alt, position)
select '00000000-0000-0000-0000-0000000fa001', '00000000-0000-0000-0000-0000000f6001', '00000000-0000-0000-0000-0000000f00b1', name, 'image/jpeg', 'image', 10, '', right(split_part(name, '.', 1), 1)::int
  from storage.objects where bucket_id = 'post-media' and name like '00000000-0000-0000-0000-0000000fa001/%';

create or replace function pg_temp.run(p_who text, p_sql text, p_expect text, p_label text)
returns void language plpgsql as $$
declare v_state text := 'ok'; v_n integer := 0; v_msg text := '';
begin
  perform set_config('request.jwt.claims', jsonb_build_object(
    'sub', '00000000-0000-0000-0000-0000000f00' || p_who, 'role', 'authenticated', 'aal', 'aal2')::text, true);
  execute 'set local role authenticated';
  begin execute p_sql; get diagnostics v_n = row_count;
    -- What was allowed is undone, so one check never feeds the next.
    if p_expect like 'try%' then raise exception 'undo'; end if;
  exception when others then
    v_msg := sqlerrm;
    if v_msg <> 'undo' then v_state := 'REFUSED'; end if;
  end;
  execute 'reset role';
  perform set_config('request.jwt.claims', '', true);
  insert into results (ok, label, got) values (
    case p_expect when 'REFUSED' then v_state = 'REFUSED' and v_msg ~* 'pairing has ended|row-level security|check constraint|faster than'
                  when 'NONE' then v_state = 'ok' and v_n = 0
                  else v_state = 'ok' and v_n > 0 end,
    p_label, v_state || ' ' || v_n || ' ' || v_msg);
end $$;

\set B1 '\'00000000-0000-0000-0000-0000000f00b1\''
\set LIVE '\'00000000-0000-0000-0000-0000000f9001\''
\set DONE '\'00000000-0000-0000-0000-0000000f9002\''

-- WHILE THEY WALK, everything works.
create temp table tries (k text, sql text) on commit drop;
insert into tries values
 ('a message', 'insert into public.messages (pairing_id, sender_id, body) values (%1$L, %2$L, ''Hello'')'),
 ('a photo', 'insert into public.pairing_media (pairing_id, owner_id, title, path, mime, size) values (%1$L, %2$L, ''p'', %1$L || ''/00000000-0000-4000-8000-000000000009'', ''image/png'', 5)'),
 ('its file', 'insert into storage.objects (bucket_id, name, owner) values (''pairing-media'', %1$L || ''/00000000-0000-4000-8000-000000000009'', %2$L)'),
 ('an appointment', 'insert into public.meetings (pairing_id, church_id, title, starts_at, mode, created_by) values (%1$L, ''00000000-0000-0000-0000-0000000fa001'', ''Tea'', now() + interval ''1 day'', ''online'', %2$L)'),
 ('a study', 'insert into public.lesson_assignments (pairing_id, series_id, assigned_by) values (%1$L, ''00000000-0000-0000-0000-0000000f7001'', %2$L)');
select pg_temp.run('b1', format(sql, :LIVE, :B1), 'try', 'A Guide sends ' || k || ' while the two are walking') from tries;

update public.pairings set status = 'archived' where id = :DONE::uuid;

select pg_temp.run('b1', format(sql, :DONE, :B1), 'REFUSED', 'Once it has ended, a former Guide cannot send ' || k) from tries;
select pg_temp.run('a2', format(sql, :DONE, '00000000-0000-0000-0000-0000000f00a2'), 'REFUSED', 'nor can the Explorer: ' || k) from tries where k = 'a message';
select pg_temp.run('b1', 'select private.edit_message(''00000000-0000-0000-0000-0000000f8001'', ''New words'')', 'REFUSED', 'An old message cannot be edited into a new one');
select pg_temp.run('b1', 'select private.react_to(''00000000-0000-0000-0000-0000000f8002'', null, ''👍'')', 'REFUSED', 'nor a reaction sent');
select pg_temp.run('b1', 'select private.delete_message(''00000000-0000-0000-0000-0000000f8003'')', 'ok', 'What somebody said can still be taken back');
select pg_temp.run('a2', format('select 1 from public.messages where pairing_id = %L', :DONE), 'ok', 'and the conversation can still be read');
update public.pairings set status = 'paused' where id = :DONE::uuid;
select pg_temp.run('b1', format(sql, :DONE, :B1), 'REFUSED', 'A paused pairing takes nothing either: ' || k) from tries where k = 'a message';

-- A FILE ROW NAMES ITS OWN AUTHOR'S FILE.
\set ROW 'insert into public.lesson_files (lesson_id, church_id, added_by, name, path) values (\'00000000-0000-0000-0000-0000000f7002\', \'00000000-0000-0000-0000-0000000fa001\', %L, \'f\', %L)'
select pg_temp.run('b1', format(:'ROW', :B1, 'lessons/00000000-0000-0000-0000-0000000f00b1/one.pdf'), 'try', 'A Guide attaches a file of their own to their lesson');
select pg_temp.run('b1', format(:'ROW', :B1, p), 'REFUSED', 'but not ' || k)
  from (values ('somebody else''s handout', 'lessons/00000000-0000-0000-0000-0000000f00d1/one.pdf'),
               ('evidence from a report', 'reports/00000000-0000-0000-0000-0000000f00a1/one.jpg'),
               ('a photo from a conversation', '00000000-0000-0000-0000-0000000f9002/00000000-0000-4000-8000-000000000003'),
               ('somebody''s picture', 'avatars/00000000-0000-0000-0000-0000000f00a1/one.jpg')) v(k, p);

-- A POST'S FILES: its author, and the leaders of its own church.
\set GONE 'delete from storage.objects where bucket_id = \'post-media\' and name like \'00000000-0000-0000-0000-0000000fa001/%\''
select pg_temp.run('a1', :'GONE', 'NONE', 'An Explorer removes no file of a notice');
select pg_temp.run('d1', :'GONE', 'try', 'A Director removes the files of a notice in their own church');
update public.churches set name = '00000000-0000-0000-0000-0000000fa002/x' where id = '00000000-0000-0000-0000-0000000fa002';
insert into results (ok, label, got)
select not exists (select 1 from pg_policies where schemaname = 'storage' and coalesce(qual, '') ~ 'foldername\(c\.name\)'),
  'A church''s name is never read as an address in the file store', 'checked';
select pg_temp.run('d9', :'GONE', 'NONE', 'and renaming a church opens no other church''s files');

-- ONE DAY'S WORTH.
insert into storage.objects (bucket_id, name, owner, metadata)
select 'pairing-media', 'avatars/00000000-0000-0000-0000-0000000f00a1/' || n, '00000000-0000-0000-0000-0000000f00a1', '{"size": 10485760}'::jsonb from generate_series(1, 60) n;
select pg_temp.run('a1', 'insert into storage.objects (bucket_id, name, owner) values (''pairing-media'', ''avatars/00000000-0000-0000-0000-0000000f00a1/x'', ''00000000-0000-0000-0000-0000000f00a1'')', 'REFUSED', 'Somebody who has filled their day waits for tomorrow');
select pg_temp.run('b1', 'insert into storage.objects (bucket_id, name, owner) values (''pairing-media'', ''avatars/00000000-0000-0000-0000-0000000f00b1/x'', ''00000000-0000-0000-0000-0000000f00b1'')', 'try', 'and nobody else is held up by it');
insert into public.meetings (pairing_id, church_id, title, starts_at, mode, created_by)
select :LIVE::uuid, '00000000-0000-0000-0000-0000000fa001', 'Tea', now() + interval '1 day', 'online', :B1::uuid from generate_series(1, 10);
select pg_temp.run('b1', format(sql, :LIVE, :B1), 'REFUSED', 'Ten appointments in a minute is a script, not a person') from tries where k = 'an appointment';

\o
do $$
declare r record; failed int := 0; total int := 0;
begin
  for r in select * from results order by n loop
    total := total + 1;
    if r.ok then raise notice 'OK    %', r.label;
    else failed := failed + 1; raise notice 'FAIL  % (got: %)', r.label, r.got; end if;
  end loop;
  if total < 28 then raise exception 'only % checks ran; expected at least 28', total; end if;
  if failed > 0 then raise exception '% of % checks failed', failed, total; end if;
end $$;
rollback;
