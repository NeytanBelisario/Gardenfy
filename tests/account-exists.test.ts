import assert from 'node:assert/strict';
import test from 'node:test';

import { parseAccountEmail } from '../supabase/functions/account-exists/core';

test('normalizes the address and rejects anything that is not an e-mail', () => {
  assert.equal(parseAccountEmail({ email: '  Ana@Exemplo.com ' }), 'ana@exemplo.com');
  for (const value of [null, {}, { email: 1 }, { email: 'ana' }, { email: 'a b@c.com' }, { email: 'a'.repeat(250) + '@c.com' }]) {
    assert.equal(parseAccountEmail(value), null);
  }
});
