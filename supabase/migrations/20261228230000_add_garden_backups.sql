create table public.garden_backups (
  user_id uuid primary key references auth.users(id) on delete cascade,
  revision uuid not null default gen_random_uuid(),
  updated_at timestamptz not null default now(),
  payload jsonb not null check (jsonb_typeof(payload) = 'object' and octet_length(payload::text) <= 8388608)
);

alter table public.garden_backups enable row level security;
revoke all on public.garden_backups from public, anon, authenticated;
grant select on public.garden_backups to authenticated;
create policy "Read own garden backup" on public.garden_backups
  for select to authenticated using ((select auth.uid()) = user_id);

create function public.save_garden_backup(expected_user_id uuid, expected_revision uuid, backup_payload jsonb)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  saved_revision uuid;
begin
  if auth.uid() is null or auth.uid() is distinct from expected_user_id then
    raise exception 'Authentication required' using errcode = '28000';
  end if;

  if expected_revision is null then
    insert into public.garden_backups (user_id, payload)
      values (expected_user_id, backup_payload)
      on conflict (user_id) do nothing
      returning revision into saved_revision;
  else
    update public.garden_backups
    set payload = backup_payload, updated_at = now(), revision = gen_random_uuid()
    where user_id = expected_user_id and revision = expected_revision
    returning revision into saved_revision;
  end if;

  if saved_revision is null then
    raise exception 'Backup changed' using errcode = '40001';
  end if;
  return saved_revision;
end;
$$;

revoke all on function public.save_garden_backup(uuid, uuid, jsonb) from public, anon, authenticated;
grant execute on function public.save_garden_backup(uuid, uuid, jsonb) to authenticated;
