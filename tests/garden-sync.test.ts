import assert from 'node:assert/strict';
import test from 'node:test';
import { gardenSyncPlan } from '../src/features/account/gardenSyncPlan';

const cursor = { revision: 'remote-v1', fingerprint: 'local-v1', updatedAt: '2026-12-28T12:00:00Z' };

test('the first signed-in device uploads local gardens and an empty device restores the account', () => {
  assert.equal(gardenSyncPlan(null, 'empty', 0, null), 'idle');
  assert.equal(gardenSyncPlan(null, 'imported', 1, null), 'upload');
  assert.equal(gardenSyncPlan(null, 'empty', 0, 'remote-v1'), 'download');
  assert.equal(gardenSyncPlan(null, 'imported', 1, 'remote-v1'), 'initial-merge');
});

test('local edits and deletions are sent, but concurrent remote edits cannot be overwritten', () => {
  assert.equal(gardenSyncPlan(cursor, 'local-v1', 1, 'remote-v1'), 'idle');
  assert.equal(gardenSyncPlan(cursor, 'local-v2', 1, 'remote-v1'), 'upload');
  assert.equal(gardenSyncPlan(cursor, 'empty', 0, 'remote-v1'), 'upload');
  assert.equal(gardenSyncPlan(cursor, 'local-v1', 1, 'remote-v2'), 'download');
  assert.equal(gardenSyncPlan(cursor, 'local-v2', 1, 'remote-v2'), 'conflict');
});
