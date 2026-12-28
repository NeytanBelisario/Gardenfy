import assert from 'node:assert/strict';
import test from 'node:test';
import { createGardensStore } from '../src/features/gardens/storeCore';
import { plantCatalog } from '../src/features/gardens/catalog';
import { deserializeGardenData, GARDENS_SCHEMA_VERSION } from '../src/features/gardens/persistence';
import { agendaDay, agendaWeekStart, buildCareAgenda, careStatistics } from '../src/features/gardens/careAgenda';
import { parseGardenAccess } from '../src/features/account/gardenAccess';

async function fixture() {
  let raw: string | null = null;
  let fail = false;
  let sequence = 0;
  const removed: string[] = [];
  const storage = { async getItem() { return raw; }, async setItem(_key: string, value: string) { if (fail) throw new Error('disk full'); raw = value; } };
  const photos = { async save() { return `gardenfy-photo:photo-evolution-${++sequence}.jpg`; }, async remove(uri: string) { removed.push(uri); }, resolve: (uri: string) => uri };
  const store = createGardensStore(storage, photos);
  await store.hydrate();
  const garden = await store.createGarden({ name: 'Sala', environment: 'indoor', icon: 'eco', imageUrl: '' });
  const plant = await store.addPlantToGarden(garden.id, plantCatalog[0]);
  return { store, garden, plant, storage, photos, removed, getRaw: () => raw!, fail: () => { fail = true; } };
}

test('account backup restores history and photos once without replacing gardens already on the device', async () => {
  const origin = await fixture();
  const capture = 'data:image/jpeg;base64,YWJj';
  await origin.store.addPlantProgressPhoto(origin.garden.id, origin.plant.id, 'file:///new.jpg', { occurredAt: '2026-01-01T12:00:00.000Z', note: 'Nova folha' });
  const watering = await origin.store.recordPlantCare(origin.garden.id, origin.plant.id, 'water');
  const payload = await origin.store.exportBackup(async () => capture);
  assert.deepEqual(payload.photos, [capture]);

  const destination = await fixture();
  await destination.store.updateGarden(destination.garden.id, { name: 'Meu jardim offline', icon: 'eco', environment: 'indoor' });
  const restoredRef = 'gardenfy-photo:photo-restored.jpg';
  const save = async (data: string) => { assert.equal(data, capture); return restoredRef; };
  assert.equal(await destination.store.restoreBackup(payload, save, async () => {}), 1);
  assert.equal(await destination.store.restoreBackup(payload, async () => { throw new Error('duplicate'); }, async () => {}), 0);
  const restarted = createGardensStore(destination.storage, destination.photos);
  await restarted.hydrate();
  const restored = restarted.getSnapshot().gardens.find(garden => garden.id === origin.garden.id);
  assert.deepEqual(restored?.plants[0].history, [watering]);
  assert.equal(restored?.plants[0].progressPhotos?.[0].uri, restoredRef);
  assert.equal(restored?.plants[0].progressPhotos?.[0].note, 'Nova folha');
  assert.ok(restarted.getSnapshot().gardens.some(garden => garden.name === 'Meu jardim offline'));
});

test('a failed backup restore preserves local data and cleans up restored photos', async () => {
  const origin = await fixture();
  await origin.store.addPlantProgressPhoto(origin.garden.id, origin.plant.id, 'file:///new.jpg', { occurredAt: '2026-01-01T12:00:00.000Z', note: '' });
  const payload = await origin.store.exportBackup(async () => 'data:image/jpeg;base64,YWJj');
  const destination = await fixture();
  const before = destination.getRaw();
  await assert.rejects(destination.store.restoreBackup({ ...payload, photos: [] }, async () => { throw new Error('not reached'); }, async () => {}), /foto está faltando/);
  destination.fail();
  await assert.rejects(destination.store.restoreBackup(payload, async () => 'gardenfy-photo:photo-rollback.jpg', async () => {}), /Nenhuma alteração/);
  assert.equal(destination.getRaw(), before);
  assert.deepEqual(destination.removed, ['gardenfy-photo:photo-rollback.jpg']);
});

test('a remote restore refuses to replace gardens edited while the request was in progress', async () => {
  const origin = await fixture();
  const payload = await origin.store.exportBackup(async () => { throw new Error('no local photos expected'); });
  const destination = await fixture();
  const expected = destination.store.getSnapshot().gardens;
  await destination.store.updateGarden(destination.garden.id, { name: 'Mudei offline', icon: 'eco', environment: 'indoor' });
  await assert.rejects(destination.store.restoreBackup(payload, async () => { throw new Error('no local photos expected'); },
    async () => {}, { expected }), /mudaram/);
  assert.equal(destination.store.getSnapshot().gardens[0].name, 'Mudei offline');
});

test('v4 loads without manufacturing photo dates and the next write keeps existing data in v5', async () => {
  const { store, garden, plant, getRaw } = await fixture();
  const legacy = JSON.parse(getRaw());
  legacy.version = 4;
  const migrated = deserializeGardenData(JSON.stringify(legacy));
  assert.deepEqual(migrated.gardens[0].plants[0].progressPhotos, undefined);
  await store.addPlantProgressPhoto(garden.id, plant.id, 'file:///new.jpg', { occurredAt: '2026-01-01T12:00:00.000Z', note: ' Nova folha ' });
  const saved = JSON.parse(getRaw());
  assert.equal(saved.version, GARDENS_SCHEMA_VERSION);
  assert.equal(saved.gardens[0].plants[0].imageUrl, plant.imageUrl);
  assert.equal(saved.gardens[0].plants[0].progressPhotos[0].note, 'Nova folha');
});

test('photo metadata and files survive restart, editing and deletion preserve the other photos', async () => {
  const { store, garden, plant, storage, photos, removed } = await fixture();
  const first = await store.addPlantProgressPhoto(garden.id, plant.id, 'file:///one.jpg', { occurredAt: '2026-01-01T12:00:00.000Z', note: '' });
  const second = await store.addPlantProgressPhoto(garden.id, plant.id, 'file:///two.jpg', { occurredAt: '2026-01-02T12:00:00.000Z', note: '' });
  const restarted = createGardensStore(storage, photos);
  await restarted.hydrate();
  await restarted.updatePlantProgressPhoto(garden.id, plant.id, second.id, { occurredAt: '2026-01-03T12:00:00.000Z', note: 'Registro corrigido' });
  await restarted.deletePlantProgressPhoto(garden.id, plant.id, first.id);
  assert.deepEqual(restarted.getSnapshot().gardens[0].plants[0].progressPhotos, [{ ...second, occurredAt: '2026-01-03T12:00:00.000Z', note: 'Registro corrigido' }]);
  assert.deepEqual(removed, [first.uri]);
  await restarted.deleteGarden(garden.id);
  assert.ok(removed.includes(second.uri));
});

test('a failed photo write rolls back only the new file and a failed deletion keeps all saved photos', async () => {
  const { store, garden, plant, getRaw, fail, removed } = await fixture();
  const first = await store.addPlantProgressPhoto(garden.id, plant.id, 'file:///one.jpg', { occurredAt: '2026-01-01T12:00:00.000Z', note: '' });
  const raw = getRaw(); fail();
  await assert.rejects(store.addPlantProgressPhoto(garden.id, plant.id, 'file:///two.jpg', { occurredAt: '2026-01-02T12:00:00.000Z', note: '' }));
  await assert.rejects(store.deletePlantProgressPhoto(garden.id, plant.id, first.id));
  assert.equal(getRaw(), raw);
  assert.deepEqual(removed, ['gardenfy-photo:photo-evolution-2.jpg']);
  assert.equal(store.getSnapshot().gardens[0].plants[0].progressPhotos?.length, 1);
});

test('reidentification retains album photos and deleting a referenced album entry keeps the main photo', async () => {
  const { store, garden, plant, removed } = await fixture();
  const candidate = { scientificName: 'Monstera deliciosa', commonName: 'Costela-de-adão', confidence: 0.9 };
  await store.savePlantIdentification(garden.id, candidate, 'file:///one.jpg', plant.name, plant.id);
  await store.savePlantIdentification(garden.id, candidate, 'file:///two.jpg', plant.name, plant.id);
  const album = store.getSnapshot().gardens[0].plants[0].progressPhotos!;
  assert.equal(album.length, 2);
  assert.deepEqual(removed, [plant.imageUrl]);
  await store.deletePlantProgressPhoto(garden.id, plant.id, album[1].id);
  assert.deepEqual(removed, [plant.imageUrl]);
  await store.deletePlant(garden.id, plant.id);
  assert.deepEqual(new Set(removed.filter(uri => uri.startsWith('gardenfy-photo:'))), new Set(album.map(photo => photo.uri)));
});

test('invalid or future photo dates and corrupt album metadata preserve the original storage', async () => {
  const { store, garden, plant, getRaw } = await fixture();
  const raw = getRaw();
  await assert.rejects(store.addPlantProgressPhoto(garden.id, plant.id, 'file:///bad.jpg', { occurredAt: '2099-01-01T12:00:00.000Z', note: '' }));
  assert.equal(getRaw(), raw);
  const data = JSON.parse(raw);
  data.gardens[0].plants[0].progressPhotos = [{ id: 'one', uri: 'gardenfy-photo:../../bad.jpg', occurredAt: '2026-01-01T12:00:00.000Z', note: '', source: 'user' }];
  assert.throws(() => deserializeGardenData(JSON.stringify(data)));
});

test('v4 preserves a personal identification photo using its recorded date and retains it after replacement', async () => {
  const { store, garden, plant, photos } = await fixture();
  const identified = await store.savePlantIdentification(garden.id, { scientificName: 'Monstera deliciosa', commonName: 'Costela-de-adão', confidence: 0.9 }, 'file:///old.jpg', plant.name, plant.id);
  const legacyPlant = { ...identified };
  delete legacyPlant.progressPhotos;
  let raw = JSON.stringify({ version: 4, gardens: [{ ...store.getSnapshot().gardens[0], plants: [legacyPlant] }] });
  const original = raw;
  const storage = { async getItem() { return raw; }, async setItem(_key: string, value: string) { raw = value; } };
  const restarted = createGardensStore(storage, photos);
  await restarted.hydrate();
  assert.equal(raw, original);
  const photo = restarted.getSnapshot().gardens[0].plants[0].progressPhotos![0];
  assert.equal(photo.uri, identified.imageUrl);
  assert.equal(photo.occurredAt, identified.species?.identifiedAt);
  const updated = await restarted.savePlantIdentification(garden.id, { scientificName: 'Monstera deliciosa', commonName: 'Costela-de-adão', confidence: 0.9 }, 'file:///new.jpg', plant.name, plant.id);
  assert.equal(updated.progressPhotos?.length, 2);
});

test('the agenda keeps Sunday in the previous Monday-based week across years', () => {
  assert.equal(agendaDay(agendaWeekStart(new Date(2027, 0, 3, 23))), '2026-12-28');
  assert.equal(agendaDay(agendaWeekStart(new Date(2027, 0, 4, 0))), '2027-01-04');
});

test('agenda projects repeated calendar dates across months and recalculates after watering', async () => {
  const { store, garden, plant } = await fixture();
  await store.setPlantWateringInterval(garden.id, plant.id, 2);
  const record = await store.recordPlantCare(garden.id, plant.id, 'water');
  await store.updatePlantCare(garden.id, plant.id, record.id, { careType: 'water', occurredAt: new Date(2026, 0, 30, 10).toISOString() });
  const now = new Date(2026, 1, 1, 12);
  const agenda = buildCareAgenda(store.getSnapshot().gardens, now, 7, now);
  assert.deepEqual(agenda.map(entry => entry.day), ['2026-02-01', '2026-02-03', '2026-02-05', '2026-02-07']);
  await store.updatePlantCare(garden.id, plant.id, record.id, { careType: 'water', occurredAt: new Date(2026, 1, 1, 10).toISOString() });
  const recalculated = buildCareAgenda(store.getSnapshot().gardens, now, 7, now);
  assert.equal(recalculated[0].state, 'recorded');
  assert.deepEqual(recalculated.filter(entry => entry.state === 'planned').map(entry => entry.day), ['2026-02-03', '2026-02-05', '2026-02-07']);
  assert.equal(careStatistics(store.getSnapshot().gardens, now).water, 1);
});

test('access requires explicit server flags and rejects malformed or negative credit balances', () => {
  assert.deepEqual(parseGardenAccess([{ is_plus: true, analysis_credits: 2, analyses_enabled: false }]), { plus: true, credits: 2, analysesEnabled: false });
  for (const payload of [null, [], [{ is_plus: 'true', analysis_credits: 2, analyses_enabled: true }], [{ is_plus: false, analysis_credits: -1, analyses_enabled: true }]]) {
    assert.throws(() => parseGardenAccess(payload));
  }
});
