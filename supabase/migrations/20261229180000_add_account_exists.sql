-- Password recovery tells the user when an e-mail has no account.
-- Only the rate-limited account-exists Edge Function can ask.
create function public.account_exists(p_email text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from auth.users where email = lower(trim(p_email)) and not is_sso_user);
$$;

revoke all on function public.account_exists(text) from public, anon, authenticated;
grant execute on function public.account_exists(text) to service_role;
