import assert from 'node:assert/strict';
import test from 'node:test';
import type { User } from '@supabase/supabase-js';

import { accountPresentation } from '../src/features/account/accountPresentation';

test('Google picture remains usable when avatar_url is empty or malformed', () => {
  const user: User = { id: 'test', aud: 'authenticated', created_at: '2026-12-20T12:00:00Z', app_metadata: {}, user_metadata: { avatar_url: '', picture: 'https://example.test/photo.jpg', full_name: ' Maria ' } };
  assert.deepEqual(accountPresentation(user), { name: 'Maria', photo: 'https://example.test/photo.jpg' });
  user.user_metadata.avatar_url = 'https://';
  assert.equal(accountPresentation(user).photo, 'https://example.test/photo.jpg');
});

test('Google identity supplies the photo when user metadata has no photo', () => {
  const user: User = { id: 'test', aud: 'authenticated', created_at: '2026-12-20T12:00:00Z', app_metadata: {}, user_metadata: {}, identities: [{ id: 'google-test', identity_id: 'identity-test', user_id: 'test', provider: 'google', identity_data: { picture: 'https://example.test/google.jpg', name: 'Ana' } }] };
  assert.deepEqual(accountPresentation(user), { name: 'Ana', photo: 'https://example.test/google.jpg' });
  assert.deepEqual(accountPresentation(undefined), { name: 'Meu perfil', photo: null });
});
