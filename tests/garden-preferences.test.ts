import assert from 'node:assert/strict';
import test from 'node:test';

import { deserializeGardens, type GardensStorage } from '../src/features/gardens/persistence';
import { createManagedPhotoStorage } from '../src/features/gardens/photoStorageCore';
import { createGardensStore } from '../src/features/gardens/storeCore';
import type { PlantCatalogItem } from '../src/features/gardens/types';
import { buildReminderSchedule } from '../src/features/reminders/reminderPlan';

const draft = { name: 'Varanda', environment: 'outdoor' as const, icon: 'cactus' as const, imageUrl: '' };
const item: PlantCatalogItem = { id: 'c1', name: 'Jiboia', subtitle: 'Folhagem', category: 'foliage', categoryLabel: 'Folhagem', imageUrl: 'https://example.com/plant.jpg' };

async function fixture() {
  const memory = { raw: null as string | null, fail: false };
  const storage: GardensStorage = {
    async getItem() { return memory.raw; },
    async setItem(_key, value) { if (memory.fail) throw new Error('disk'); memory.raw = value; },
  };
  const files = new Map<string, string>();
  const photos = createManagedPhotoStorage({
    directoryUri: () => 'file:///photos',
    async copy(source, name) { files.set(name, source); },
    async remove(name) { files.delete(name); },
  });
  const store = createGardensStore(storage, photos);
  await store.hydrate();
  return { memory, files, store };
}

test('garden preferences survive a restart and can be cleared', async () => {
  const { memory, store } = await fixture();
  const garden = await store.createGarden({ ...draft, iconCover: true, tone: 'clay', remindersMuted: true, defaultLightSpot: 'sun' });
  const saved = deserializeGardens(memory.raw)[0];
  assert.deepEqual([saved.icon, saved.iconCover, saved.tone, saved.remindersMuted, saved.defaultLightSpot], ['cactus', true, 'clay', true, 'sun']);

  await store.updateGarden(garden.id, { name: 'Sala', environment: 'indoor', icon: 'eco' });
  assert.equal(deserializeGardens(memory.raw)[0].tone, 'clay', 'preferences left out are kept');

  await store.updateGarden(garden.id, { ...draft, iconCover: undefined, tone: undefined, remindersMuted: undefined, defaultLightSpot: undefined });
  const cleared = deserializeGardens(memory.raw)[0];
  for (const key of ['iconCover', 'tone', 'remindersMuted', 'defaultLightSpot']) assert.equal(key in cleared, false, key);
});

test('cover photo is copied, replaced and removed with its file', async () => {
  const { files, store } = await fixture();
  const garden = await store.createGarden(draft, 'file:///tmp/a.jpg');
  assert.deepEqual([...files.values()], ['file:///tmp/a.jpg']);

  await store.updateGarden(garden.id, { ...draft, imageUrl: garden.imageUrl });
  assert.equal(files.size, 1, 'saving other fields keeps the photo');

  const replaced = await store.updateGarden(garden.id, { ...draft, imageUrl: garden.imageUrl }, 'file:///tmp/b.jpg');
  assert.notEqual(replaced.imageUrl, garden.imageUrl);
  assert.deepEqual([...files.values()], ['file:///tmp/b.jpg']);

  await store.updateGarden(garden.id, draft);
  assert.equal(store.getSnapshot().gardens[0].imageUrl, '');
  assert.equal(files.size, 0);
});

test('a failed save keeps the previous cover and discards the new copy', async () => {
  const { memory, files, store } = await fixture();
  memory.fail = true;
  await assert.rejects(store.createGarden(draft, 'file:///tmp/a.jpg'), /Nenhuma alteração/);
  assert.equal(files.size, 0);

  memory.fail = false;
  const garden = await store.createGarden(draft, 'file:///tmp/a.jpg');
  memory.fail = true;
  await assert.rejects(store.updateGarden(garden.id, draft, 'file:///tmp/b.jpg'), /Nenhuma alteração/);
  assert.deepEqual([...files.values()], ['file:///tmp/a.jpg']);
  assert.equal(store.getSnapshot().gardens[0].imageUrl, garden.imageUrl);
});

test('a nameless garden is refused before copying its photo', async () => {
  const { files, store } = await fixture();
  await assert.rejects(store.createGarden({ ...draft, name: ' ' }, 'file:///tmp/a.jpg'), /Informe um nome/);
  assert.equal(files.size, 0);
});

test('default light reaches new plants only, whatever the way they are added', async () => {
  const { store } = await fixture();
  const garden = await store.createGarden(draft);
  const before = await store.addPlantToGarden(garden.id, item);
  await store.updateGarden(garden.id, { ...draft, defaultLightSpot: 'shade' });
  const catalog = await store.addPlantToGarden(garden.id, item);
  const analyzed = await store.addAnalyzedPlantToGarden(garden.id, { plantName: 'Pilea', health: 'Boa', vitality: 80, water: 4, light: 6, growthDays: 30 }, 'file:///tmp/p.jpg');
  const candidate = { scientificName: 'Monstera deliciosa', commonName: 'Costela-de-adão', confidence: 0.9 };
  const identified = await store.savePlantIdentification(garden.id, candidate, 'file:///tmp/m.jpg', 'Monstera');
  assert.deepEqual([catalog.lightSpot, analyzed.lightSpot, identified.lightSpot], ['shade', 'shade', 'shade']);

  await store.savePlantIdentification(garden.id, candidate, 'file:///tmp/n.jpg', 'Jiboia', before.id);
  const plants = store.getSnapshot().gardens[0].plants;
  assert.equal(plants.find((plant) => plant.id === before.id)?.lightSpot, undefined);
});

test('a muted garden stays out of the daily reminder without affecting the others', async () => {
  const { store } = await fixture();
  for (const [name, remindersMuted] of [['Sala', undefined], ['Varanda', true]] as const) {
    const garden = await store.createGarden({ ...draft, name, remindersMuted });
    const plant = await store.addPlantToGarden(garden.id, { ...item, name: 'Planta da ' + name });
    await store.setPlantWateringInterval(garden.id, plant.id, 2);
    await store.recordPlantCare(garden.id, plant.id, 'water');
  }
  const gardens = store.getSnapshot().gardens;
  const water = buildReminderSchedule(gardens, { enabled: true, hour: 9 }).filter((entry) => entry.kind === 'water');
  assert.ok(water.length);
  assert.ok(water.every((entry) => entry.plantCount === 1 && entry.title.includes('Sala')));
  assert.deepEqual(buildReminderSchedule(gardens.filter((garden) => garden.remindersMuted), { enabled: true, hour: 9 }), []);
});

test('an icon or colour from a newer version falls back instead of blocking the gardens', async () => {
  const { memory, store } = await fixture();
  await store.createGarden({ ...draft, tone: 'clay' });
  const data = JSON.parse(memory.raw!);
  Object.assign(data.gardens[0], { icon: 'bonsai', tone: 'neon' });
  const garden = deserializeGardens(JSON.stringify(data))[0];
  assert.equal(garden.icon, 'potted-plant');
  assert.equal(garden.tone, undefined);
  Object.assign(data.gardens[0], { icon: undefined });
  assert.throws(() => deserializeGardens(JSON.stringify(data)), /inválidos/);
});
