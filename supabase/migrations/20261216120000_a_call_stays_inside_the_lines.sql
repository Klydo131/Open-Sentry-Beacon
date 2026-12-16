-- A call stays inside the lines: video and voice calls in the chat.
--
-- ---------------------------------------------------------------------------
-- The full description is docs/VIDEO-CALLS.md. In short:
--
-- WHO: a Guide and their own Explorer (an ACTIVE pairing) call each other. A
-- leader who manages the church (manages_church) calls a Guide in it. A Guide
-- does not call a leader; they send a request and the leaders are told.
-- Leaders never call Explorers. Nobody else calls anybody.
--
-- OFF until a leader of the church switches calls on. Nobody under 18 is in a
-- call without BOTH the guardian's recorded consent (0034) and the church's
-- separate switch for minors. The log marks every call a minor was in.
--
-- WHAT IS KEPT: the call log (who, when, answered, ended, video or voice). It
-- is written only by the functions below, never through the data API, and no
-- one deletes from it; when an account is deleted the name on a row goes and
-- the row stays. WHAT IS NOT: the call itself (it travels phone to phone and
-- is never recorded), and the connection details the phones swap, which carry
-- network addresses: they live in call_signals, readable by the two people
-- only, and are deleted when the call ends.
--
-- Proved by supabase/tests/a-call-stays-inside-the-lines.sql, written first.
-- ---------------------------------------------------------------------------

begin;

-- ---------------------------------------------------------------------------
-- The church's switch.
-- ---------------------------------------------------------------------------
create table if not exists public.church_call_settings (
  church_id  uuid primary key references public.churches(id) on delete cascade,
  calls_on   boolean not null default false,
  minors_on  boolean not null default false,
  updated_by uuid references public.profiles(id) on delete set null,
  updated_at timestamptz not null default now(),
  -- Calls for minors are a narrower switch inside calls, never instead of it.
  constraint church_call_minors_need_calls check (not minors_on or calls_on)
);

alter table public.church_call_settings enable row level security;

drop policy if exists church_call_settings_read on public.church_call_settings;
create policy church_call_settings_read on public.church_call_settings
  for select to authenticated
  using (
    (church_id = (select public.my_church_id()) and (select public.is_approved_user()))
    or public.manages_church(church_id)
  );

-- Read only. set_church_calls() is the one way to change it.
revoke all on public.church_call_settings from anon, authenticated;
grant select on public.church_call_settings to authenticated;

-- ---------------------------------------------------------------------------
-- The call log.
-- ---------------------------------------------------------------------------
create table if not exists public.calls (
  id             uuid primary key default gen_random_uuid(),
  church_id      uuid not null references public.churches(id) on delete cascade,
  pairing_id     uuid references public.pairings(id) on delete set null,
  kind           text not null check (kind in ('pairing', 'leader_guide')),
  caller_id      uuid references public.profiles(id) on delete set null,
  callee_id      uuid references public.profiles(id) on delete set null,
  video          boolean not null default true,
  minor_involved boolean not null default false,
  state          text not null default 'ringing'
                 check (state in ('ringing', 'active', 'ended', 'missed', 'declined')),
  started_at     timestamptz not null default now(),
  answered_at    timestamptz,
  ended_at       timestamptz,
  ended_by       uuid references public.profiles(id) on delete set null
);

create index if not exists calls_caller_idx on public.calls (caller_id, started_at desc);
create index if not exists calls_callee_idx on public.calls (callee_id, started_at desc);
create index if not exists calls_church_idx on public.calls (church_id, started_at desc);
create index if not exists calls_open_idx   on public.calls (state) where state in ('ringing', 'active');

alter table public.calls enable row level security;

-- The two people in it, and the leaders who hold safeguarding for the church.
-- It is metadata: who, when, how long. Never what was said.
drop policy if exists calls_read on public.calls;
create policy calls_read on public.calls
  for select to authenticated
  using (
    caller_id = (select auth.uid())
    or callee_id = (select auth.uid())
    or public.manages_church(church_id)
  );

drop policy if exists a_suspended_account_sees_nothing on public.calls;
create policy a_suspended_account_sees_nothing on public.calls
  as restrictive for select to authenticated
  using ((select private.i_am_not_suspended()));

revoke all on public.calls from anon, authenticated;
grant select on public.calls to authenticated;

-- ---------------------------------------------------------------------------
-- The connection details: one offer, one answer, gone when the call ends.
-- ---------------------------------------------------------------------------
create table if not exists public.call_signals (
  id         bigint generated always as identity primary key,
  call_id    uuid not null references public.calls(id) on delete cascade,
  from_id    uuid not null references public.profiles(id) on delete cascade,
  to_id      uuid not null references public.profiles(id) on delete cascade,
  kind       text not null check (kind in ('offer', 'answer')),
  sdp        text not null check (length(sdp) between 1 and 16000),
  created_at timestamptz not null default now(),
  -- The phones gather every route before they send, so one of each is all a
  -- call ever needs; a second is somebody trying to flood the other phone.
  unique (call_id, kind)
);

create index if not exists call_signals_to_idx on public.call_signals (to_id);

alter table public.call_signals enable row level security;

-- The two people only. Not the leaders: this holds network addresses, and
-- nothing a leader needs.
drop policy if exists call_signals_read on public.call_signals;
create policy call_signals_read on public.call_signals
  for select to authenticated
  using (from_id = (select auth.uid()) or to_id = (select auth.uid()));

drop policy if exists a_suspended_account_sees_nothing on public.call_signals;
create policy a_suspended_account_sees_nothing on public.call_signals
  as restrictive for select to authenticated
  using ((select private.i_am_not_suspended()));

revoke all on public.call_signals from anon, authenticated;
grant select on public.call_signals to authenticated;

-- ---------------------------------------------------------------------------
-- A Guide's request for a call.
-- ---------------------------------------------------------------------------
create table if not exists public.call_requests (
  id         uuid primary key default gen_random_uuid(),
  church_id  uuid not null references public.churches(id) on delete cascade,
  guide_id   uuid references public.profiles(id) on delete set null,
  note       text not null default '' check (length(note) <= 200),
  created_at timestamptz not null default now()
);

create index if not exists call_requests_church_idx on public.call_requests (church_id, created_at desc);
create index if not exists call_requests_guide_idx  on public.call_requests (guide_id, created_at desc);

alter table public.call_requests enable row level security;

drop policy if exists call_requests_read on public.call_requests;
create policy call_requests_read on public.call_requests
  for select to authenticated
  using (guide_id = (select auth.uid()) or public.manages_church(church_id));

revoke all on public.call_requests from anon, authenticated;
grant select on public.call_requests to authenticated;

-- ---------------------------------------------------------------------------
-- Housekeeping both people's phones rely on: a call that rang for a minute
-- was missed, a call left open for four hours was ended, and the connection
-- details of any call that is over are deleted. Run whenever somebody starts
-- a call, so nobody is left looking busy because a phone lost its signal.
-- ---------------------------------------------------------------------------
-- Every open call in the database, not only the caller's: a call both phones
-- abandoned would otherwise keep its network addresses until one of those two
-- people called again. calls_open_idx keeps this to the few open rows. The end
-- time logged is when the call was given up on, not when it was noticed.
create or replace function private.close_stale_calls()
returns void language plpgsql security definer set search_path to 'public' as $$
begin
  update public.calls set state = 'missed', ended_at = started_at + interval '60 seconds'
   where state = 'ringing' and started_at < now() - interval '60 seconds';
  update public.calls set state = 'ended', ended_at = coalesce(answered_at, started_at) + interval '4 hours'
   where state = 'active' and coalesce(answered_at, started_at) < now() - interval '4 hours';
  delete from public.call_signals s
   using public.calls c
   where s.call_id = c.id and c.state not in ('ringing', 'active');
end $$;

revoke all on function private.close_stale_calls() from public, anon, authenticated;

-- Calls ask a stricter question than the MINOR badge (0033): an Explorer who
-- never gave a birthday has not been shown to be an adult, so a call treats
-- them as under 18. Guides and leaders keep is_minor's answer.
create or replace function private.calls_as_minor(p public.profiles)
returns boolean language sql stable set search_path to 'public' as $$
  select public.is_minor(p.birthday) or (p.role = 'ds' and p.birthday is null);
$$;

revoke all on function private.calls_as_minor(public.profiles) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- set_church_calls: the one way to switch calls on or off.
-- ---------------------------------------------------------------------------
create or replace function public.set_church_calls(p_church uuid, p_on boolean, p_minors boolean)
returns boolean language plpgsql security definer set search_path to 'public' as $$
begin
  if p_church is null or not public.manages_church(p_church) then
    raise exception 'Only the church''s leaders switch calls on or off.' using errcode = '42501';
  end if;
  insert into public.church_call_settings (church_id, calls_on, minors_on, updated_by, updated_at)
  values (p_church, coalesce(p_on, false), coalesce(p_on, false) and coalesce(p_minors, false), auth.uid(), now())
  on conflict (church_id) do update
     set calls_on   = excluded.calls_on,
         minors_on  = excluded.minors_on,
         updated_by = excluded.updated_by,
         updated_at = excluded.updated_at;
  return coalesce(p_on, false);
end $$;

-- ---------------------------------------------------------------------------
-- start_call: every rule in one place.
-- ---------------------------------------------------------------------------
create or replace function public.start_call(p_callee uuid, p_video boolean default true)
returns uuid language plpgsql security definer set search_path to 'public' as $$
declare
  v_me       public.profiles%rowtype;
  v_them     public.profiles%rowtype;
  v_pairing  public.pairings%rowtype;
  v_kind     text;
  v_church   uuid;
  v_settings public.church_call_settings%rowtype;
  v_minor    boolean;
  v_id       uuid;
begin
  select * into v_me from public.profiles where id = (select auth.uid());
  if v_me.id is null or not v_me.is_approved or v_me.suspended_at is not null then
    raise exception 'You need an approved account to call somebody.' using errcode = '42501';
  end if;

  -- One message for every refusal about the other person, so the answer does
  -- not tell a stranger whether somebody exists, is suspended or is a minor.
  select * into v_them from public.profiles where id = p_callee;
  if v_them.id is null or v_them.id = v_me.id or not v_them.is_approved or v_them.suspended_at is not null then
    raise exception 'You cannot call this person.' using errcode = '42501';
  end if;

  select * into v_pairing from public.pairings p
   where p.status = 'active'
     and ((p.dm_id = v_me.id and p.ds_id = v_them.id) or (p.ds_id = v_me.id and p.dm_id = v_them.id))
   limit 1;

  if v_pairing.id is not null then
    v_kind := 'pairing';
    select church_id into v_church from public.profiles where id = v_pairing.ds_id;
  elsif v_them.role = 'dm' and v_them.church_id is not null
        and v_me.role in ('admin', 'executive')
        and public.manages_church(v_them.church_id) then
    v_kind := 'leader_guide';
    v_church := v_them.church_id;
  else
    raise exception 'You cannot call this person.' using errcode = '42501';
  end if;

  select * into v_settings from public.church_call_settings where church_id = v_church;
  if not coalesce(v_settings.calls_on, false) then
    raise exception 'Calls are not switched on for this church.' using errcode = '42501';
  end if;

  v_minor := private.calls_as_minor(v_me) or private.calls_as_minor(v_them);
  if v_minor then
    if not coalesce(v_settings.minors_on, false)
       or (private.calls_as_minor(v_me)   and v_me.guardian_consent_at   is null)
       or (private.calls_as_minor(v_them) and v_them.guardian_consent_at is null) then
      raise exception 'You cannot call this person.' using errcode = '42501';
    end if;
  end if;

  perform private.close_stale_calls();

  if exists (
    select 1 from public.calls
     where state in ('ringing', 'active')
       and (caller_id in (v_me.id, v_them.id) or callee_id in (v_me.id, v_them.id))
  ) then
    raise exception 'One of you is already in a call.' using errcode = '55000';
  end if;

  -- Ten calls in ten minutes is not a conversation.
  if (select count(*) from public.calls
       where caller_id = v_me.id and started_at > now() - interval '10 minutes') >= 10 then
    raise exception 'Too many calls in a short time. Wait a few minutes.' using errcode = '54000';
  end if;

  insert into public.calls (church_id, pairing_id, kind, caller_id, callee_id, video, minor_involved)
  values (v_church, v_pairing.id, v_kind, v_me.id, v_them.id, coalesce(p_video, true), v_minor)
  returning id into v_id;

  insert into public.notifications (user_id, type, title, body, data)
  values (v_them.id, 'call',
          case when coalesce(p_video, true) then 'Incoming video call' else 'Incoming voice call' end,
          coalesce(v_me.full_name, 'A member') || ' is calling.',
          jsonb_build_object('call_id', v_id));

  return v_id;
end $$;

-- ---------------------------------------------------------------------------
-- answer_call: the person called picks up, or declines.
-- ---------------------------------------------------------------------------
create or replace function public.answer_call(p_call uuid, p_accept boolean)
returns text language plpgsql security definer set search_path to 'public' as $$
declare
  v_call public.calls%rowtype;
begin
  if not public.is_approved_user() then
    raise exception 'You need an approved account.' using errcode = '42501';
  end if;
  select * into v_call from public.calls where id = p_call for update;
  if v_call.id is null or v_call.callee_id is distinct from (select auth.uid()) then
    raise exception 'That call is not yours to answer.' using errcode = '42501';
  end if;
  if v_call.state <> 'ringing' or v_call.started_at < now() - interval '60 seconds' then
    raise exception 'That call has already ended.' using errcode = '55000';
  end if;

  if coalesce(p_accept, false) then
    update public.calls set state = 'active', answered_at = now() where id = p_call;
    return 'active';
  end if;

  update public.calls set state = 'declined', ended_at = now(), ended_by = auth.uid() where id = p_call;
  delete from public.call_signals where call_id = p_call;
  return 'declined';
end $$;

-- ---------------------------------------------------------------------------
-- call_signal: the offer from the caller, the answer from the person called.
-- ---------------------------------------------------------------------------
create or replace function public.call_signal(p_call uuid, p_kind text, p_sdp text)
returns boolean language plpgsql security definer set search_path to 'public' as $$
declare
  v_me   uuid := (select auth.uid());
  v_call public.calls%rowtype;
begin
  if not public.is_approved_user() then
    raise exception 'You need an approved account.' using errcode = '42501';
  end if;
  select * into v_call from public.calls where id = p_call;
  if v_call.id is null or v_me is null or v_me not in (v_call.caller_id, v_call.callee_id) then
    raise exception 'That call is not yours.' using errcode = '42501';
  end if;
  if v_call.state not in ('ringing', 'active') then
    raise exception 'That call has already ended.' using errcode = '55000';
  end if;
  if p_kind = 'offer' then
    if v_me <> v_call.caller_id then
      raise exception 'Only the caller sends the offer.' using errcode = '42501';
    end if;
  elsif p_kind = 'answer' then
    if v_me <> v_call.callee_id or v_call.state <> 'active' then
      raise exception 'Only the person called sends the answer, once they pick up.' using errcode = '42501';
    end if;
  else
    raise exception 'Unknown kind of signal.' using errcode = '22023';
  end if;
  if p_sdp is null or length(p_sdp) < 1 or length(p_sdp) > 16000 then
    raise exception 'That is not a connection offer.' using errcode = '22023';
  end if;

  insert into public.call_signals (call_id, from_id, to_id, kind, sdp)
  values (p_call, v_me,
          case when v_me = v_call.caller_id then v_call.callee_id else v_call.caller_id end,
          p_kind, p_sdp);
  return true;
end $$;

-- ---------------------------------------------------------------------------
-- end_call: either person hangs up. Ending a call that is already over is not
-- an error: both phones may press it at once.
-- ---------------------------------------------------------------------------
create or replace function public.end_call(p_call uuid)
returns text language plpgsql security definer set search_path to 'public' as $$
declare
  v_me    uuid := (select auth.uid());
  v_call  public.calls%rowtype;
  v_state text;
begin
  select * into v_call from public.calls where id = p_call for update;
  if v_call.id is null or v_me is null or v_me not in (v_call.caller_id, v_call.callee_id) then
    raise exception 'That call is not yours.' using errcode = '42501';
  end if;

  if v_call.state in ('ringing', 'active') then
    v_state := case when v_call.state = 'ringing' then 'missed' else 'ended' end;
    update public.calls set state = v_state, ended_at = now(), ended_by = v_me where id = p_call;
  else
    v_state := v_call.state;
  end if;

  delete from public.call_signals where call_id = p_call;
  return v_state;
end $$;

-- ---------------------------------------------------------------------------
-- request_call: a Guide asks the church's leaders to call them.
-- ---------------------------------------------------------------------------
create or replace function public.request_call(p_note text default '')
returns uuid language plpgsql security definer set search_path to 'public' as $$
declare
  v_me public.profiles%rowtype;
  v_id uuid;
begin
  select * into v_me from public.profiles where id = (select auth.uid());
  if v_me.id is null or not v_me.is_approved or v_me.suspended_at is not null
     or v_me.role <> 'dm' or v_me.church_id is null then
    raise exception 'Only a Guide asks the leaders for a call.' using errcode = '42501';
  end if;
  if not coalesce((select calls_on from public.church_call_settings where church_id = v_me.church_id), false) then
    raise exception 'Calls are not switched on for this church.' using errcode = '42501';
  end if;
  if exists (select 1 from public.call_requests
              where guide_id = v_me.id and created_at > now() - interval '15 minutes') then
    raise exception 'Your request has been sent. The leaders have been told.' using errcode = '54000';
  end if;

  insert into public.call_requests (church_id, guide_id, note)
  values (v_me.church_id, v_me.id, left(btrim(coalesce(p_note, '')), 200))
  returning id into v_id;

  -- Everybody who may call this Guide back: the church's Admins, and the
  -- Executive Directors who oversee it.
  insert into public.notifications (user_id, type, title, body, data)
  select p.id, 'call_request', 'A Guide asked for a call',
         coalesce(v_me.full_name, 'A Guide') || ' would like you to call them.',
         jsonb_build_object('request_id', v_id, 'guide_id', v_me.id)
    from public.profiles p
   where p.is_approved and p.suspended_at is null
     and ((p.role = 'admin' and p.church_id = v_me.church_id)
          or (p.role = 'executive' and exists (
                select 1 from public.church_executives ce
                 where ce.church_id = v_me.church_id and ce.executive_id = p.id)));

  return v_id;
end $$;

-- ---------------------------------------------------------------------------
-- Who may run what.
-- ---------------------------------------------------------------------------
revoke all on function public.set_church_calls(uuid, boolean, boolean) from public, anon;
revoke all on function public.start_call(uuid, boolean)               from public, anon;
revoke all on function public.answer_call(uuid, boolean)              from public, anon;
revoke all on function public.call_signal(uuid, text, text)           from public, anon;
revoke all on function public.end_call(uuid)                          from public, anon;
revoke all on function public.request_call(text)                      from public, anon;
grant execute on function public.set_church_calls(uuid, boolean, boolean) to authenticated;
grant execute on function public.start_call(uuid, boolean)               to authenticated;
grant execute on function public.answer_call(uuid, boolean)              to authenticated;
grant execute on function public.call_signal(uuid, text, text)           to authenticated;
grant execute on function public.end_call(uuid)                          to authenticated;
grant execute on function public.request_call(text)                      to authenticated;

-- ---------------------------------------------------------------------------
-- Live: the incoming call, its answer and the connection details reach the
-- phones without a reload. Realtime applies the read rules above per
-- subscriber, so each person hears only their own calls.
-- ---------------------------------------------------------------------------
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
     where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'calls'
  ) then
    alter publication supabase_realtime add table public.calls;
  end if;
  if not exists (
    select 1 from pg_publication_tables
     where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'call_signals'
  ) then
    alter publication supabase_realtime add table public.call_signals;
  end if;
end $$;

comment on table public.calls is
  'The call log: who called whom, when, answered, ended. Never the call itself. Written only by start_call, answer_call and end_call.';
comment on table public.call_signals is
  'Short-lived connection details for a call in progress. The two people only; deleted when the call ends.';
comment on table public.church_call_settings is
  'Whether a church has switched calls on, and separately on for minors. Off until a leader changes it.';
comment on table public.call_requests is
  'A Guide''s request that the church''s leaders call them.';

commit;
