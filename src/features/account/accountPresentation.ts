import type { User } from '@supabase/supabase-js';

export function accountPresentation(user: User | undefined) {
  const google = user?.identities?.find(identity => identity.provider === 'google')?.identity_data;
  const sources = [user?.user_metadata, google];
  const names = sources.flatMap(data => [data?.display_name, data?.full_name, data?.name]);
  const photos = sources.flatMap(data => [data?.avatar_url, data?.picture]);
  const name = names.find((value): value is string => typeof value === 'string' && Boolean(value.trim()));
  const photo = photos.find((value): value is string => {
    if (typeof value !== 'string') return false;
    try { return new URL(value).protocol === 'https:'; } catch { return false; }
  });
  return { name: name?.trim() ?? 'Meu perfil', photo: photo ?? null };
}
