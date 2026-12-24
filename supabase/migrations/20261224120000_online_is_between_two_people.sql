-- Online is between two people: "typing", "Online" and "Last online" in a chat.
--
-- ---------------------------------------------------------------------------
-- WHO SEES IT. The other person in an ACTIVE conversation, and nobody else: no
-- leader, no list, no count. The table has no read rule at all, so the only way
-- to it is talk_pulse(), which answers about one person: the one across from
-- you in the conversation you name.
--
-- BOTH, OR NEITHER. Somebody who hides theirs does not see the other's. The
-- answer does not say which of the two is hiding.
--
-- OFF UNTIL CHOSEN for anybody not known to be 18 or older, by the same rule
-- calls use (private.calls_as_minor). On for everybody else, with a switch.
--
-- WHAT IS KEPT: the latest time, written over each time. There is no history to
-- read, hand over or lose. The time given out is rounded to five minutes, and
-- after thirty days none is given. Hiding it deletes what was kept.
--
-- Proved by supabase/tests/online-is-between-two-people.sql.
-- ---------------------------------------------------------------------------

begin;

create table if not exists public.last_online (
  person_id uuid primary key references public.profiles(id) on delete cascade,
  -- Null until the person chooses, so the default can depend on their age today.
  shown     boolean,
  seen_at   timestamptz,
  typing_in uuid references public.pairings(id) on delete set null,
  typing_at timestamptz
);

alter table public.last_online enable row level security;
-- No policy, and no grant: read and written only by the functions below.
revoke all on public.last_online from public, anon, authenticated;

comment on table public.last_online is
  'The latest time a person was here, never a history. No read rule: talk_pulse() gives it to the other person in an active conversation, when both show theirs.';

create or replace function private.shows_when_online(p_person uuid)
returns boolean language sql stable security definer set search_path to 'public' as $$
  select coalesce(
    (select o.shown from public.last_online o where o.person_id = p.id),
    not private.calls_as_minor(p))
  from public.profiles p
  where p.id = p_person and p.is_approved and p.suspended_at is null;
$$;
revoke all on function private.shows_when_online(uuid) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- talk_pulse: say "I am here", and ask about the person across from me.
-- ---------------------------------------------------------------------------
create or replace function public.talk_pulse(p_pairing uuid default null, p_typing boolean default false)
returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare
  v_me    uuid := (select auth.uid());
  v_other uuid;
  v_them  public.last_online%rowtype;
begin
  if v_me is null or not public.is_approved_user() or not private.i_am_not_suspended() then
    raise exception 'Not signed in.' using errcode = '42501';
  end if;

  if p_pairing is not null then
    select case when p.dm_id = v_me then p.ds_id else p.dm_id end into v_other
      from public.pairings p
     where p.id = p_pairing and p.status = 'active' and v_me in (p.dm_id, p.ds_id);
    if v_other is null then
      raise exception 'That conversation is not yours.' using errcode = '42501';
    end if;
  end if;

  if not coalesce(private.shows_when_online(v_me), false) then
    -- `ask`: hidden only because no birthday was given, and never asked.
    -- Somebody known to be under 18 is not asked; the switch is in Settings.
    return jsonb_build_object('shown', false, 'ask',
      (select p.birthday is null from public.profiles p where p.id = v_me)
      and not exists (select 1 from public.last_online o where o.person_id = v_me and o.shown is not null));
  end if;

  insert into public.last_online as o (person_id, seen_at, typing_in, typing_at)
  values (v_me, now(),
          case when p_typing then p_pairing end,
          case when p_typing and p_pairing is not null then now() end)
  on conflict (person_id) do update
     set seen_at   = excluded.seen_at,
         -- "I am here", said from no conversation, does not stop the typing in one.
         typing_in = case when p_pairing is null then o.typing_in else excluded.typing_in end,
         typing_at = case when p_pairing is null then o.typing_at else excluded.typing_at end
   -- A quiet repeat writes nothing.
   where o.seen_at is null or o.seen_at < now() - interval '20 seconds'
      or excluded.typing_in is not null or o.typing_in is not null;

  if v_other is null or not coalesce(private.shows_when_online(v_other), false) then
    return jsonb_build_object('shown', true);
  end if;

  select * into v_them from public.last_online where person_id = v_other;
  if v_them.seen_at is null or v_them.seen_at < now() - interval '30 days' then
    return jsonb_build_object('shown', true);
  end if;
  return jsonb_build_object(
    'shown',  true,
    'online', v_them.seen_at > now() - interval '90 seconds',
    'typing', coalesce(v_them.typing_in = p_pairing and v_them.typing_at > now() - interval '8 seconds', false),
    'seen',   date_bin(interval '5 minutes', v_them.seen_at, timestamptz '2000-01-01 00:00:00+00'));
end $$;

-- ---------------------------------------------------------------------------
-- The switch, and what is kept about me.
-- ---------------------------------------------------------------------------
create or replace function public.show_when_online(p_on boolean)
returns boolean language plpgsql security definer set search_path to 'public' as $$
declare
  v_me uuid := (select auth.uid());
begin
  if v_me is null or not public.is_approved_user() or not private.i_am_not_suspended() then
    raise exception 'Not signed in.' using errcode = '42501';
  end if;
  insert into public.last_online as o (person_id, shown) values (v_me, coalesce(p_on, false))
  on conflict (person_id) do update
     set shown     = excluded.shown,
         seen_at   = case when excluded.shown then o.seen_at end,
         typing_in = null,
         typing_at = null;
  return coalesce(p_on, false);
end $$;

create or replace function public.my_last_online()
returns jsonb language sql stable security definer set search_path to 'public' as $$
  select jsonb_build_object(
    'shown', coalesce(private.shows_when_online((select auth.uid())), false),
    'seen_at', (select o.seen_at from public.last_online o where o.person_id = (select auth.uid())))
  where (select private.i_am_not_suspended());
$$;

revoke all on function public.talk_pulse(uuid, boolean) from public, anon;
revoke all on function public.show_when_online(boolean) from public, anon;
revoke all on function public.my_last_online() from public, anon;
grant execute on function public.talk_pulse(uuid, boolean) to authenticated;
grant execute on function public.show_when_online(boolean) to authenticated;
grant execute on function public.my_last_online() to authenticated;

commit;
