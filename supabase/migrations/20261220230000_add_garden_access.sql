-- Entitlements are provisioned by the server. Clients can only read their access.
create table public.garden_access (
  user_id uuid primary key references auth.users(id) on delete cascade,
  plus_until timestamptz,
  analysis_credits integer not null default 0 check (analysis_credits >= 0)
);
alter table public.garden_access enable row level security;
revoke all on public.garden_access from anon, authenticated;
grant select on public.garden_access to authenticated;
grant all on public.garden_access to service_role;
create policy "Read own garden access" on public.garden_access for select to authenticated using (user_id = (select auth.uid()));

create table public.garden_analysis_settings (
  singleton boolean primary key default true check (singleton),
  enabled boolean not null default false
);
insert into public.garden_analysis_settings (singleton, enabled) values (true, false);
alter table public.garden_analysis_settings enable row level security;
revoke all on public.garden_analysis_settings from anon, authenticated;
grant all on public.garden_analysis_settings to service_role;

create function public.get_garden_access()
returns table (is_plus boolean, analysis_credits integer, analyses_enabled boolean)
language sql stable security definer set search_path = ''
as $$
  select coalesce(access.plus_until > now(), false), coalesce(access.analysis_credits, 0),
    coalesce((select enabled from public.garden_analysis_settings where singleton), false)
  from (select auth.uid() as user_id) viewer
  left join public.garden_access access on access.user_id = viewer.user_id
  where viewer.user_id is not null;
$$;
revoke all on function public.get_garden_access() from public, anon;
grant execute on function public.get_garden_access() to authenticated;
