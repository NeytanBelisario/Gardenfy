import { useSyncExternalStore } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { plantPhotos } from './photoStorage';
import { createGardensStore } from './storeCore';
import type { GardenDetails, GardenSummary } from './types';
import { WATER_POINTS } from './rewards';

const store = createGardensStore(AsyncStorage, plantPhotos);

export const hydrateGardensStore = store.hydrate;
export const exportGardenBackup = store.exportBackup;
export const restoreGardenBackup = store.restoreBackup;
export const createGarden = store.createGarden;
export const updateGarden = store.updateGarden;
export const updatePlant = store.updatePlant;
export const addPlantProgressPhoto = store.addPlantProgressPhoto;
export const updatePlantProgressPhoto = store.updatePlantProgressPhoto;
export const deletePlantProgressPhoto = store.deletePlantProgressPhoto;
export const deleteGarden = store.deleteGarden;
export const recordPlantCare = store.recordPlantCare;
export const claimDailyBonus = store.claimDailyBonus;
export const redeemReward = store.redeemReward;
export const setPlantWateringInterval = store.setPlantWateringInterval;
export const setPlantLightSpot = store.setPlantLightSpot;
export const applyCareEstimate = store.applyCareEstimate;
export const getGardensSnapshot = store.getSnapshot;
export const subscribeGardens = store.subscribe;
export const updatePlantCare = store.updatePlantCare;
export const deletePlantCare = store.deletePlantCare;
export const deletePlant = store.deletePlant;
export const addPlantToGarden = store.addPlantToGarden;
export const savePlantIdentification = store.savePlantIdentification;
export const addAnalyzedPlantToGarden = store.addAnalyzedPlantToGarden;
export const updatePlantAnalysis = store.updatePlantAnalysis;

export function getWaterPointsEarned(recordId: string) {
  return store.getSnapshot().rewards.water.some((grant) => grant.recordId === recordId) ? WATER_POINTS : 0;
}

function toSummary(garden: GardenDetails): GardenSummary {
  const { averageHydration: _averageHydration, plants: _plants, ...summary } = garden;
  return { ...summary, imageUrl: plantPhotos.resolve(summary.imageUrl) };
}

export function useGardensState() {
  return useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot);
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
