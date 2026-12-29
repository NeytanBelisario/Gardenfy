import assert from 'node:assert/strict';
import test from 'node:test';
import { getAchievements } from '../src/features/gardens/achievements';
import { plantCatalog } from '../src/features/gardens/catalog';
import { deserializeGardenData, serializeGardens } from '../src/features/gardens/persistence';
import { emptyRewards, pointBalance } from '../src/features/gardens/rewards';
import { createGardensStore } from '../src/features/gardens/storeCore';

const daysAgo = (days: number) => { const date = new Date(); date.setDate(date.getDate() - days); return date.toISOString(); };
const photos = { async save(uri: string) { return uri; }, async remove() {}, resolve: (uri: string) => uri };

async function fixture() {
  let raw: string | null = null;
  let fail = false;
  const storage = { async getItem() { return raw; }, async setItem(_key: string, value: string) { if (fail) throw new Error('disk full'); raw = value; } };
  const store = createGardensStore(storage, photos);
  await store.hydrate();
  return { store, storage, setFail: (value: boolean) => { fail = value; } };
}

test('an achievement pays once, survives restart and stays claimed after the garden is deleted', async () => {
  const { store, storage, setFail } = await fixture();
  await assert.rejects(store.claimAchievement('first-garden'), /ainda não/);
  const garden = await store.createGarden({ name: 'Varanda', environment: 'indoor', icon: 'eco', imageUrl: '' });

  setFail(true);
  await assert.rejects(store.claimAchievement('first-garden'));
  assert.equal(pointBalance(store.getSnapshot().rewards), 0);
  setFail(false);

  const [claim, duplicate] = await Promise.allSettled([store.claimAchievement('first-garden'), store.claimAchievement('first-garden')]);
  assert.equal(claim.status, 'fulfilled');
  assert.equal(duplicate.status, 'rejected');
  await store.deleteGarden(garden.id);

  const restarted = createGardensStore(storage, photos);
  await restarted.hydrate();
  const { gardens, rewards } = restarted.getSnapshot();
  assert.equal(pointBalance(rewards), 5);
  assert.equal(getAchievements(gardens, rewards)[0].state, 'claimed');
  await assert.rejects(restarted.claimAchievement('first-garden'), /já resgatou/);
});

test('the best streak unlocks a milestone while progress follows the current streak', async () => {
  const { store } = await fixture();
  const garden = await store.createGarden({ name: 'Varanda', environment: 'indoor', icon: 'eco', imageUrl: '' });
  const plant = await store.addPlantToGarden(garden.id, plantCatalog[0]);
  await store.setPlantWateringInterval(garden.id, plant.id, 5);
  // On time from day -20 to -10, late until watered again two days ago.
  for (const days of [20, 15, 2]) {
    const record = await store.recordPlantCare(garden.id, plant.id, 'water');
    await store.updatePlantCare(garden.id, plant.id, record.id, { careType: 'water', occurredAt: daysAgo(days) });
  }
  const { gardens, rewards } = store.getSnapshot();
  const byId = new Map(getAchievements(gardens, rewards).map((item) => [item.id, item]));
  assert.equal(byId.get('streak-7')?.state, 'claimable');
  assert.equal(byId.get('streak-30')?.state, 'pending');
  assert.deepEqual(byId.get('streak-30')?.progress, { value: 3, total: 30 });
  await assert.rejects(store.claimAchievement('streak-30'), /ainda não/);
});

test('wallets saved before achievements still load, and invalid ones are refused', () => {
  const { achievements: _achievements, ...legacy } = emptyRewards();
  const saved = JSON.parse(serializeGardens([], emptyRewards())) as Record<string, unknown>;
  assert.deepEqual(deserializeGardenData(JSON.stringify({ ...saved, rewards: legacy })).rewards, emptyRewards());
  for (const achievements of [['unknown'], ['first-garden', 'first-garden'], 'first-garden']) {
    assert.throws(() => deserializeGardenData(JSON.stringify({ ...saved, rewards: { ...legacy, achievements } })));
  }
});
