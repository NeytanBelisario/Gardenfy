import { useSyncExternalStore } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { plantPhotos } from './photoStorage';
import { GARDENS_STORAGE_KEY } from './persistence';
import { createGardensStore } from './storeCore';
import type { GardenDetails, GardenSummary } from './types';
import { WATER_POINTS } from './rewards';
import { plantPhotoReferences } from './plantProgress';

const guestOwnerKey = '@gardenfy/guest-imported-by';
const accountKey = (id: string) => GARDENS_STORAGE_KEY + ':account:' + id;
export const gardenSyncCursorKey = (id: string) => '@gardenfy/cloud-sync:' + id;
export const accountGardenStorageKey = accountKey;
type Store = ReturnType<typeof createGardensStore>;
let activeOwner: string | null | undefined;
let activeStore = createGardensStore(AsyncStorage, plantPhotos);
let activation: Promise<void> = Promise.resolve();
const listeners = new Set<() => void>();
const deletedOwners = new Set<string>();
const notify = () => listeners.forEach(listener => listener());
let unsubscribe = activeStore.subscribe(notify);

function withWorkspaceLock<T>(key: string, task: () => Promise<T>) {
  return typeof navigator !== 'undefined' && navigator.locks ? navigator.locks.request(key, task) : task();
}

export function activateGardenWorkspace(owner: string | null) {
  const task = activation.then(async () => {
    if (owner === activeOwner) return activeStore.hydrate();
    await activeStore.waitForWrites();
    const initialize = async () => {
      const importedBy = await AsyncStorage.getItem(guestOwnerKey);
      const key = owner ? accountKey(owner) : importedBy ? GARDENS_STORAGE_KEY + ':visitor' : GARDENS_STORAGE_KEY;
      if (owner && !importedBy) await AsyncStorage.setItem(guestOwnerKey, owner);
      const shouldImport = !!owner && (!importedBy || importedBy === owner);
      if (shouldImport && await AsyncStorage.getItem(key) === null) {
        const guest = await AsyncStorage.getItem(GARDENS_STORAGE_KEY);
        if (guest !== null) {
          await AsyncStorage.setItem(key, guest);
          await AsyncStorage.removeItem(GARDENS_STORAGE_KEY);
        }
      }
      let loaded: string | null = null;
      return createGardensStore({
        async getItem() { loaded = await AsyncStorage.getItem(key); return loaded; },
        async setItem(_key, value) {
          await withWorkspaceLock(key, async () => {
            if (await AsyncStorage.getItem(key) !== loaded) throw new Error('O acervo mudou em outra aba.');
            await AsyncStorage.setItem(key, value);
            loaded = value;
          });
        },
      }, plantPhotos);
    };
    // Lock first import across tabs so two accounts cannot claim the guest gardens.
    const next = await withWorkspaceLock('gardenfy-workspace-import', initialize);
    unsubscribe();
    activeOwner = owner;
    activeStore = next;
    unsubscribe = next.subscribe(notify);
    notify();
    return next.hydrate();
  });
  activation = task.catch(() => undefined);
  return task;
}

export function getActiveGardenWorkspace(owner: string) {
  return activeOwner === owner && !deletedOwners.has(owner) ? activeStore : null;
}

export async function deleteGardenWorkspace(owner: string) {
  const current = getActiveGardenWorkspace(owner);
  deletedOwners.add(owner);
  await current?.waitForWrites();
  const photos = current?.getSnapshot().gardens.flatMap(garden => [
    garden.imageUrl, ...garden.plants.flatMap(plantPhotoReferences),
  ]) ?? [];
  await AsyncStorage.multiRemove([accountKey(owner), gardenSyncCursorKey(owner)]);
  await Promise.all([...new Set(photos.filter(Boolean))].map(photo => plantPhotos.remove(photo)));
}

export function gardenWorkspaceMatches(owner: string | null) {
  return owner === activeOwner;
}

export function getGardensSnapshot() { return activeStore.getSnapshot(); }
export function subscribeGardens(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

function callStore<K extends keyof Store>(method: K): Store[K] {
  return ((...args: unknown[]) => Reflect.apply(activeStore[method], activeStore, args)) as Store[K];
}

export const createGarden = callStore('createGarden');
export const updateGarden = callStore('updateGarden');
export const updatePlant = callStore('updatePlant');
export const addPlantProgressPhoto = callStore('addPlantProgressPhoto');
export const updatePlantProgressPhoto = callStore('updatePlantProgressPhoto');
export const deletePlantProgressPhoto = callStore('deletePlantProgressPhoto');
export const deleteGarden = callStore('deleteGarden');
export const recordPlantCare = callStore('recordPlantCare');
export const claimDailyBonus = callStore('claimDailyBonus');
export const redeemReward = callStore('redeemReward');
export const setPlantWateringInterval = callStore('setPlantWateringInterval');
export const setPlantLightSpot = callStore('setPlantLightSpot');
export const applyCareEstimate = callStore('applyCareEstimate');
export const updatePlantCare = callStore('updatePlantCare');
export const deletePlantCare = callStore('deletePlantCare');
export const deletePlant = callStore('deletePlant');
export const addPlantToGarden = callStore('addPlantToGarden');
export const savePlantIdentification = callStore('savePlantIdentification');
export const addAnalyzedPlantToGarden = callStore('addAnalyzedPlantToGarden');
export const updatePlantAnalysis = callStore('updatePlantAnalysis');

export function getWaterPointsEarned(recordId: string) {
  return getGardensSnapshot().rewards.water.some((grant) => grant.recordId === recordId) ? WATER_POINTS : 0;
}

function toSummary(garden: GardenDetails): GardenSummary {
  const { averageHydration: _averageHydration, plants: _plants, ...summary } = garden;
  return { ...summary, imageUrl: plantPhotos.resolve(summary.imageUrl) };
}

export function useGardensState() {
  return useSyncExternalStore(subscribeGardens, getGardensSnapshot, getGardensSnapshot);
}

export function useGardenSummaries() {
  return useGardensState().gardens.map(toSummary);
}

export function useGardenDetails(id?: string) {
  const garden = useGardensState().gardens.find((item) => item.id === id);
  if (!garden) return undefined;
  return {
    ...garden,
    plants: garden.plants.map((plant) => ({
      ...plant,
      imageUrl: plantPhotos.resolve(plant.imageUrl),
      lastAnalyzedPhotoUri: plant.lastAnalyzedPhotoUri ? plantPhotos.resolve(plant.lastAnalyzedPhotoUri) : undefined,
    })),
  };
}
