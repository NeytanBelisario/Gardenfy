import assert from 'node:assert/strict';
import { test } from 'node:test';

import { normalizeEmail, validateRegistration } from '../src/features/account/credentials';

test('preserves plus aliases and normalizes pasted email addresses', () => {
  assert.equal(normalizeEmail('  Pessoa+Jardim@Exemplo.com  '), 'pessoa+jardim@exemplo.com');
  assert.equal(normalizeEmail('pessoa@@exemplo.com'), null);
  assert.equal(normalizeEmail('pessoa @exemplo.com'), null);
});

test('allows a display name with accents and spaces while rejecting empty names and short passwords', () => {
  assert.equal(validateRegistration('  João do Jardim  ', 'flor-2026'), null);
  assert.match(validateRegistration('   ', 'flor-2026') ?? '', /nome de usuário/);
  assert.match(validateRegistration('João', 'flor') ?? '', /senha/);
});
