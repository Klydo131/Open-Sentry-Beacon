-- An ended pairing can be read, and nothing new can be put in it.
--
-- A pairing ends for a reason, and sometimes the reason is that these two
-- should no longer be in touch. The screens keep to that; from here the
-- database keeps to it as well. Both can still read what was said, and take
-- back their own words.
--
-- Three smaller rules go with it, each about files:
--   * a study's file row names a file of its own author's, as a library row
--     already must;
--   * a post's files are removed by its author, or by the leaders of its own
--     church;
--   * one person has a day's worth of room in the store.
--
-- Safe to run twice.

begin;

-- ---------------------------------------------------------------------------
-- 1. Nothing new in a pairing that is not active.
-- ---------------------------------------------------------------------------
-- A trigger, not only a rule on the table, so the functions that write with the
-- owner's rights (edit_message, react_to) keep it too.
create or replace function private.only_while_walking()
returns trigger language plpgsql security definer set search_path to 'public', 'pg_temp' as $$
declare
  was text;
  now_ text;
begin
  if (select auth.uid()) is null then
    return new;   -- the server's own work: a migration, a clean-up
  end if;
  if tg_op = 'UPDATE' then
    -- An edit or a changed reaction is something new. Emptying one is taking it
    -- back, and that is always allowed.
    was  := to_jsonb(old) ->> tg_argv[0];
    now_ := to_jsonb(new) ->> tg_argv[0];
    if now_ is not distinct from was or coalesce(now_, '') = '' then
      return new;
    end if;
  end if;
  if not exists (select 1 from public.pairings p where p.id = new.pairing_id and p.status = 'active') then
    raise exception 'This pairing has ended, so nothing new can be added to it.' using errcode = '42501';
  end if;
  return new;
end $$;
revoke all on function private.only_while_walking() from public, anon, authenticated;

drop trigger if exists only_while_walking on public.messages;
create trigger only_while_walking before insert or update of body on public.messages
  for each row execute function private.only_while_walking('body');
drop trigger if exists only_while_walking on public.message_reactions;
create trigger only_while_walking before insert or update of emoji on public.message_reactions
  for each row execute function private.only_while_walking('emoji');
drop trigger if exists only_while_walking on public.pairing_media;
create trigger only_while_walking before insert on public.pairing_media
  for each row execute function private.only_while_walking();
drop trigger if exists only_while_walking on public.meetings;
create trigger only_while_walking before insert on public.meetings
  for each row execute function private.only_while_walking();
drop trigger if exists only_while_walking on public.lesson_assignments;
create trigger only_while_walking before insert on public.lesson_assignments
  for each row execute function private.only_while_walking();

-- An invitation to meet tells the other person each time, so it has a pace.
drop trigger if exists hold_the_pace on public.meetings;
create trigger hold_the_pace before insert on public.meetings
  for each row execute function private.hold_the_pace('created_by', '10');

-- The file itself.
create or replace function private.walking_in(p_pairing uuid)
returns boolean language sql stable security definer set search_path to 'public', 'pg_temp' as $$
  select public.in_pairing(p_pairing)
     and exists (select 1 from public.pairings p where p.id = p_pairing and p.status = 'active');
$$;
revoke all on function private.walking_in(uuid) from public, anon;
grant execute on function private.walking_in(uuid) to authenticated;

drop policy if exists pairing_media_object_add on storage.objects;
create policy pairing_media_object_add on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'pairing-media'
    and owner = (select auth.uid())
    and private.walking_in(public.pairing_folder(name))
  );

-- ---------------------------------------------------------------------------
-- 2. A study's file row names its own author's file.
-- ---------------------------------------------------------------------------
do $$
begin
  if not exists (
    select 1 from pg_constraint
     where conrelid = 'public.lesson_files'::regclass and conname = 'lesson_files_file_is_the_adders'
  ) then
    -- NOT VALID: rows written before today are left as they are.
    alter table public.lesson_files add constraint lesson_files_file_is_the_adders
      check (path ~ '^lessons/[0-9a-f-]{36}/[^/]+$' and length(path) <= 400
             and split_part(path, '/', 2) = added_by::text) not valid;
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- 3. A post's files are removed by its author, or by its own church's leaders.
-- ---------------------------------------------------------------------------
drop policy if exists post_media_file_remove on storage.objects;
create policy post_media_file_remove on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'post-media'
    and (
      owner = (select auth.uid())
      or exists (select 1 from public.churches c
                  where c.id::text = (storage.foldername(objects.name))[1]
                    and public.manages_church(c.id))
      or exists (select 1 from public.blog_posts b
                  where b.id::text = (storage.foldername(objects.name))[2]
                    and b.author_id = (select auth.uid()))
    )
  );

-- ---------------------------------------------------------------------------
-- 4. One day's worth.
-- ---------------------------------------------------------------------------
-- Beside the total the library and handouts have had since September 2026: how
-- much one person adds in a day, whatever kind of file it is.
create or replace function private.room_today(p_uid uuid)
returns boolean language sql stable security definer set search_path to 'public', 'pg_temp' as $$
  select coalesce(sum(case when (o.metadata ->> 'size') ~ '^[0-9]{1,15}$'
                           then (o.metadata ->> 'size')::bigint else 0 end), 0)
         < (case when private.on_a_paid_plan() then 500 else 100 end)::bigint * 1024 * 1024
    from storage.objects o
   where o.bucket_id = 'pairing-media'
     and o.owner = p_uid
     and o.created_at > now() - interval '1 day';
$$;
revoke all on function private.room_today(uuid) from public, anon;
grant execute on function private.room_today(uuid) to authenticated;

drop policy if exists a_day_has_a_limit on storage.objects;
create policy a_day_has_a_limit on storage.objects
  as restrictive for insert to authenticated
  with check (bucket_id <> 'pairing-media' or (select private.room_today((select auth.uid()))));

commit;
