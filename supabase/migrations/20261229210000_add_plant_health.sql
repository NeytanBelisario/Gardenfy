-- Plant health scans, credits and the points ledger. Every rule that costs money lives here:
-- clients can read their own rows and call the functions granted to `authenticated`, nothing else.

alter table public.garden_analysis_settings
  add column free_scans_per_month integer not null default 5 check (free_scans_per_month between 0 and 100),
  add column points_per_credit integer not null default 60 check (points_per_credit > 0),
  add column redeemed_credits_per_month integer not null default 4 check (redeemed_credits_per_month between 0 and 100);

create table public.point_entries (
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('water', 'bonus', 'achievement', 'redeem')),
  -- water: "<day>:<plant id>"; bonus: "<day>"; achievement: catalog id; redeem: request id.
  ref text not null check (char_length(ref) between 1 and 140),
  day date,
  points integer not null check (points <> 0),
  created_at timestamptz not null default now(),
  primary key (user_id, kind, ref)
);
create index point_entries_user_day_idx on public.point_entries (user_id, kind, day);

-- Photos are never stored, only the validated answer.
create table public.health_analyses (
  id uuid primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('basic', 'complete')),
  status text not null default 'pending' check (status in ('pending', 'done')),
  plant_ref text check (char_length(plant_ref) between 1 and 120),
  result jsonb,
  created_at timestamptz not null default now()
);
create index health_analyses_user_created_idx on public.health_analyses (user_id, created_at desc);

alter table public.point_entries enable row level security;
alter table public.health_analyses enable row level security;
revoke all on public.point_entries, public.health_analyses from public, anon, authenticated;
grant select on public.point_entries, public.health_analyses to authenticated;
grant all on public.point_entries, public.health_analyses to service_role;
create policy "Read own points" on public.point_entries for select to authenticated using (user_id = (select auth.uid()));
create policy "Read own health analyses" on public.health_analyses for select to authenticated using (user_id = (select auth.uid()));

create function public.garden_month_start()
returns timestamptz language sql stable set search_path = ''
as $$ select date_trunc('month', now() at time zone 'America/Sao_Paulo') at time zone 'America/Sao_Paulo'; $$;

-- Creates the access row when needed and locks it, so requests from one account run one at a time.
create function public.lock_garden_access(p_user_id uuid)
returns void language plpgsql set search_path = ''
as $$
begin
  insert into public.garden_access (user_id) values (p_user_id) on conflict (user_id) do nothing;
  perform 1 from public.garden_access where user_id = p_user_id for update;
end;
$$;

-- Without an account it only tells if the feature is on and what the monthly limits are.
create function public.get_health_access()
returns table (enabled boolean, free_remaining integer, credits integer, points integer,
  points_per_credit integer, redeems_remaining integer, renews_at timestamptz)
language sql stable security definer set search_path = ''
as $$
  select s.enabled,
    greatest(0, s.free_scans_per_month - (select count(*)::integer from public.health_analyses h
      where h.user_id = auth.uid() and h.kind = 'basic' and h.created_at >= public.garden_month_start()
        and (h.status = 'done' or h.created_at > now() - interval '5 minutes'))),
    coalesce((select a.analysis_credits from public.garden_access a where a.user_id = auth.uid()), 0),
    coalesce((select sum(p.points)::integer from public.point_entries p where p.user_id = auth.uid()), 0),
    s.points_per_credit,
    greatest(0, s.redeemed_credits_per_month - (select count(*)::integer from public.point_entries p
      where p.user_id = auth.uid() and p.kind = 'redeem' and p.created_at >= public.garden_month_start())),
    (public.garden_month_start() at time zone 'America/Sao_Paulo' + interval '1 month') at time zone 'America/Sao_Paulo'
  from public.garden_analysis_settings s
  where s.singleton;
$$;

-- Adds what the device wallet has and the server does not. Repeating a call never adds twice.
-- The server cannot see the plants, so it cannot prove a watering happened: the daily caps here and
-- the monthly redeem limit are what bound a forged request.
create function public.sync_points(p_water jsonb, p_bonuses jsonb, p_achievements jsonb)
returns integer
language plpgsql security definer set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_today date := (now() at time zone 'America/Sao_Paulo')::date;
  v_entry jsonb;
  v_day date;
  v_plant text;
  v_points integer;
begin
  if v_user is null then raise exception 'Authentication required' using errcode = '28000'; end if;
  if jsonb_typeof(p_water) is distinct from 'array' or jsonb_typeof(p_bonuses) is distinct from 'array'
    or jsonb_typeof(p_achievements) is distinct from 'array'
    or jsonb_array_length(p_water) > 200 or jsonb_array_length(p_bonuses) > 40 or jsonb_array_length(p_achievements) > 20 then
    raise exception 'Invalid points' using errcode = '22023';
  end if;
  perform public.lock_garden_access(v_user);

  for v_entry in select value from jsonb_array_elements(p_water) loop
    v_day := (v_entry ->> 'day')::date;
    v_plant := v_entry ->> 'plantId';
    -- One day ahead covers time zones; older entries stay only on the device.
    continue when v_day is null or v_day not between v_today - 30 and v_today + 1
      or v_plant is null or char_length(v_plant) not between 1 and 120;
    continue when (select count(*) from public.point_entries where user_id = v_user and kind = 'water' and day = v_day) >= 5;
    insert into public.point_entries (user_id, kind, ref, day, points)
      values (v_user, 'water', v_day || ':' || v_plant, v_day, 2) on conflict do nothing;
  end loop;

  for v_day in select value::date from jsonb_array_elements_text(p_bonuses) loop
    continue when v_day is null or v_day not between v_today - 30 and v_today + 1
      or not exists (select 1 from public.point_entries where user_id = v_user and kind = 'water' and day = v_day);
    insert into public.point_entries (user_id, kind, ref, day, points)
      values (v_user, 'bonus', v_day::text, v_day, 5) on conflict do nothing;
  end loop;

  -- Same catalog as src/features/gardens/rewards.ts; unknown ids are ignored.
  for v_plant in select value from jsonb_array_elements_text(p_achievements) loop
    v_points := case v_plant
      when 'first-garden' then 5 when 'first-plant' then 5 when 'first-care' then 5
      when 'streak-7' then 10 when 'streak-30' then 25 when 'streak-100' then 50 end;
    continue when v_points is null;
    insert into public.point_entries (user_id, kind, ref, points)
      values (v_user, 'achievement', v_plant, v_points) on conflict do nothing;
  end loop;

  return (select coalesce(sum(points), 0)::integer from public.point_entries where user_id = v_user);
end;
$$;

-- Outcomes: redeemed (also for a repeated request), insufficient-points, monthly-limit, disabled.
create function public.redeem_analysis_credit(p_request_id uuid)
returns text
language plpgsql security definer set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_settings public.garden_analysis_settings;
begin
  if v_user is null then raise exception 'Authentication required' using errcode = '28000'; end if;
  if p_request_id is null then raise exception 'Invalid request' using errcode = '22023'; end if;
  perform public.lock_garden_access(v_user);
  if exists (select 1 from public.point_entries where user_id = v_user and kind = 'redeem' and ref = p_request_id::text) then
    return 'redeemed';
  end if;
  select * into v_settings from public.garden_analysis_settings where singleton;
  if not coalesce(v_settings.enabled, false) then return 'disabled'; end if;
  if (select count(*) from public.point_entries where user_id = v_user and kind = 'redeem'
      and created_at >= public.garden_month_start()) >= v_settings.redeemed_credits_per_month then
    return 'monthly-limit';
  end if;
  if (select coalesce(sum(points), 0) from public.point_entries where user_id = v_user) < v_settings.points_per_credit then
    return 'insufficient-points';
  end if;
  insert into public.point_entries (user_id, kind, ref, points)
    values (v_user, 'redeem', p_request_id::text, -v_settings.points_per_credit);
  update public.garden_access set analysis_credits = analysis_credits + 1 where user_id = v_user;
  return 'redeemed';
end;
$$;

-- Reserves the free scan or the credit before the provider is called.
-- Outcomes: started, done (repeated request, with the saved result), in-progress, conflict, disabled, no-free-scans, no-credits.
create function public.begin_health_analysis(p_user_id uuid, p_id uuid, p_kind text, p_plant_ref text)
returns table (outcome text, result jsonb)
language plpgsql security invoker set search_path = ''
as $$
declare
  v_settings public.garden_analysis_settings;
  v_existing public.health_analyses;
  v_refund integer;
begin
  perform public.lock_garden_access(p_user_id);

  -- A server that died midway leaves a pending row; give back what it had reserved.
  with stale as (
    delete from public.health_analyses h
    where h.user_id = p_user_id and h.status = 'pending' and h.created_at <= now() - interval '5 minutes'
    returning h.kind
  ) select count(*) filter (where stale.kind = 'complete') into v_refund from stale;
  if v_refund > 0 then
    update public.garden_access set analysis_credits = analysis_credits + v_refund where user_id = p_user_id;
  end if;

  select * into v_existing from public.health_analyses h where h.id = p_id;
  if found then
    if v_existing.user_id <> p_user_id or v_existing.kind <> p_kind or (v_existing.status = 'done' and v_existing.result is null) then
      return query select 'conflict'::text, null::jsonb;
    elsif v_existing.status = 'done' then
      return query select 'done'::text, v_existing.result;
    else
      return query select 'in-progress'::text, null::jsonb;
    end if;
    return;
  end if;

  select * into v_settings from public.garden_analysis_settings where singleton;
  if not coalesce(v_settings.enabled, false) then
    return query select 'disabled'::text, null::jsonb; return;
  end if;
  if p_kind = 'basic' then
    if (select count(*) from public.health_analyses h where h.user_id = p_user_id and h.kind = 'basic'
        and h.created_at >= public.garden_month_start()) >= v_settings.free_scans_per_month then
      return query select 'no-free-scans'::text, null::jsonb; return;
    end if;
  else
    update public.garden_access set analysis_credits = analysis_credits - 1 where user_id = p_user_id and analysis_credits > 0;
    if not found then return query select 'no-credits'::text, null::jsonb; return; end if;
  end if;
  insert into public.health_analyses (id, user_id, kind, plant_ref) values (p_id, p_user_id, p_kind, p_plant_ref);
  return query select 'started'::text, null::jsonb;
end;
$$;

create function public.finish_health_analysis(p_user_id uuid, p_id uuid, p_result jsonb)
returns boolean language plpgsql security invoker set search_path = ''
as $$
begin
  update public.health_analyses set status = 'done', result = p_result
    where id = p_id and user_id = p_user_id and status = 'pending';
  return found;
end;
$$;

create function public.cancel_health_analysis(p_user_id uuid, p_id uuid)
returns void language plpgsql security invoker set search_path = ''
as $$
declare v_kind text;
begin
  perform public.lock_garden_access(p_user_id);
  delete from public.health_analyses where id = p_id and user_id = p_user_id and status = 'pending' returning kind into v_kind;
  if v_kind = 'complete' then
    update public.garden_access set analysis_credits = analysis_credits + 1 where user_id = p_user_id;
  end if;
end;
$$;

-- Erases the content but keeps the row, so deleting does not give a free scan back.
create function public.delete_health_analysis(p_id uuid)
returns void language plpgsql security definer set search_path = ''
as $$
begin
  if auth.uid() is null then raise exception 'Authentication required' using errcode = '28000'; end if;
  update public.health_analyses set result = null, plant_ref = null
    where id = p_id and user_id = auth.uid() and status = 'done';
end;
$$;

revoke all on function public.garden_month_start(), public.lock_garden_access(uuid), public.get_health_access(),
  public.sync_points(jsonb, jsonb, jsonb), public.redeem_analysis_credit(uuid),
  public.begin_health_analysis(uuid, uuid, text, text), public.finish_health_analysis(uuid, uuid, jsonb),
  public.cancel_health_analysis(uuid, uuid), public.delete_health_analysis(uuid) from public, anon, authenticated;
grant execute on function public.get_health_access(), public.sync_points(jsonb, jsonb, jsonb),
  public.redeem_analysis_credit(uuid), public.delete_health_analysis(uuid) to authenticated;
grant execute on function public.garden_month_start(), public.lock_garden_access(uuid),
  public.begin_health_analysis(uuid, uuid, text, text), public.finish_health_analysis(uuid, uuid, jsonb),
  public.cancel_health_analysis(uuid, uuid) to service_role;
grant execute on function public.get_health_access() to anon;
