import { createId } from './ids';
import { isPlantCandidate, type PlantCandidate, type PlantSpecies } from '../plant-identification/types';
import { normalizeCareDraft } from './plantHistory';
import { buildAnalyzedPlant, buildPlaceholderPlant, recalculateGardenStats } from './models';
import { deserializeGardenData, GARDENS_STORAGE_KEY, isLightSpot, isWateringInterval, serializeGardens, type GardensStorage } from './persistence';
import type { PlantPhotoStorage } from './photoStorageCore';
import { isCareEstimate, plantSpeciesName, sameSpecies, type CareEstimate } from './careEstimate';
import type { PlantLightSpot, CreateGardenDraft, GardenDetails, PlantAnalysisResult, PlantCatalogItem, GardenPlant, PlantCareType, PlantCareDraft, PlantCareRecord, PlantProgressDraft, PlantProgressPhoto } from './types';
import { correctWaterReward, dailyBonusStatus, emptyRewards, pointBalance, pointsForWater, rewardCatalog, rewardDay, type RewardId, type Rewards } from './rewards';
import { getWaterStatus } from './watering';
import { normalizeProgressDraft, plantPhotoReferences } from './plantProgress';
import { makeGardenBackup, readGardenBackup, restoreBackupPhotos } from './backup';

export type GardensState = {
  gardens: GardenDetails[];
  rewards: Rewards;
  status: 'loading' | 'ready' | 'error';
  error: string | null;
};

type GardenCreateInput = CreateGardenDraft & { imageUrl: string };

export function createGardensStore(storage: GardensStorage, photos: PlantPhotoStorage) {
  let state: GardensState = { gardens: [], rewards: emptyRewards(), status: 'loading', error: null };
  let hydration: Promise<void> | null = null;
  let writes: Promise<unknown> = Promise.resolve();
  const listeners = new Set<() => void>();

  function publish(next: GardensState) {
    state = next;
    listeners.forEach((listener) => listener());
  }

  function enqueue<T>(operation: () => Promise<T>): Promise<T> {
    const task = writes.then(() => {
      if (state.status !== 'ready') {
        throw new Error('Aguarde o carregamento dos jardins antes de salvar.');
      }
      return operation();
    });
    // A failed operation must not poison the queue or discard later saves.
    writes = task.catch(() => undefined);
    return task;
  }

  function findGarden(id: string) {
    const garden = state.gardens.find((item) => item.id === id);
    if (!garden) throw new Error('Jardim não encontrado.');
    return garden;
  }

  function replaceGarden(next: GardenDetails) {
    return state.gardens.map((garden) => garden.id === next.id ? next : garden);
  }

  async function cleanupPhoto(reference: string) {
    try {
      await photos.remove(reference);
    } catch {
      // Metadata is already committed (or rolled back); cleanup cannot change its result.
      console.warn('Não foi possível limpar uma foto sem uso.');
    }
  }

  async function commit(gardens: GardenDetails[], newPhoto?: string, rewards = state.rewards) {
    try {
      await storage.setItem(GARDENS_STORAGE_KEY, serializeGardens(gardens, rewards));
    } catch {
      if (newPhoto) await cleanupPhoto(newPhoto);
      throw new Error('Não foi possível salvar os dados. Nenhuma alteração foi confirmada. Tente novamente.');
    }
    publish({ gardens, rewards, status: 'ready', error: null });
  }

  function photoInUse(reference: string) {
    return state.gardens.some((garden) => garden.imageUrl === reference || garden.plants.some((plant) =>
      plantPhotoReferences(plant).includes(reference)
    ));
  }

  return {
    getSnapshot: () => state,
    waitForWrites: () => writes,
    exportBackup(readPhoto: (uri: string) => Promise<string>) {
      return enqueue(() => makeGardenBackup(state.gardens, readPhoto));
    },
    restoreBackup(payload: unknown, writePhoto: (data: string) => Promise<string>, checkAccount: () => Promise<void>,
      replace?: { expected: GardenDetails[]; keepLocal?: boolean; onApplied?: (gardens: GardenDetails[]) => void }) {
      return enqueue(async () => {
        if (replace && replace.expected !== state.gardens) throw new Error('Os jardins mudaram enquanto a conta era atualizada.');
        const { gardens, photos: backupPhotos } = readGardenBackup(payload);
        const existing = new Set(state.gardens.map(garden => garden.id));
        const replacing = replace && !replace.keepLocal;
        const incoming = replacing ? gardens : gardens.filter(garden => !existing.has(garden.id));
        if (!replacing && !incoming.length) return 0;
        const previousPhotos = replacing ? state.gardens.flatMap(garden => [
          garden.imageUrl, ...garden.plants.flatMap(plantPhotoReferences),
        ]).filter(Boolean) : [];
        const created = new Set<string>();
        try {
          const restored = await restoreBackupPhotos(incoming, backupPhotos, async data => {
            const reference = await writePhoto(data);
            created.add(reference);
            return reference;
          });
          await checkAccount();
          const next = replacing ? restored : [...state.gardens, ...restored];
          await commit(next);
          replace?.onApplied?.(next);
          for (const reference of new Set(previousPhotos)) {
            if (!photoInUse(reference)) await cleanupPhoto(reference);
          }
          return restored.length;
        } catch (error) {
          for (const reference of created) {
            if (!photoInUse(reference)) await cleanupPhoto(reference);
          }
          throw error;
        }
      });
    },
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
    hydrate(): Promise<void> {
      if (state.status === 'ready') return Promise.resolve();
      if (hydration) return hydration;
      publish({ ...state, status: 'loading', error: null });
      hydration = Promise.resolve().then(async () => {
        try {
          const raw = await storage.getItem(GARDENS_STORAGE_KEY).catch(() => {
            throw new Error('Não foi possível acessar os jardins salvos. Seus dados não foram substituídos. Tente novamente.');
          });
          const data = deserializeGardenData(raw);
          publish({ ...data, status: 'ready', error: null });
        } catch (error) {
          const message = error instanceof Error ? error.message : 'Não foi possível carregar os jardins.';
          publish({ ...state, status: 'error', error: message });
          throw error;
        } finally {
          hydration = null;
        }
      });
      return hydration;
    },
    createGarden(input: GardenCreateInput) {
      return enqueue(async () => {
        const name = input.name.trim();
        if (!name) throw new Error('Informe um nome para o jardim.');
        const next: GardenDetails = {
          ...input,
          id: createId('garden'),
          name,
          label: input.environment === 'indoor' ? 'Jardim interno' : 'Jardim externo',
          plantCount: 0,
          vitality: null,
          averageHydration: null,
          metrics: [
            { kind: 'light', label: 'Luz', value: null },
            { kind: 'water', label: 'Água', value: null },
          ],
          plants: [],
        };
        await commit([next, ...state.gardens]);
        return next;
      });
    },
    updateGarden(gardenId: string, draft: CreateGardenDraft) {
      return enqueue(async () => {
        const garden = findGarden(gardenId);
        const name = draft.name.trim();
        if (!name) throw new Error('Informe um nome para o jardim.');
        const updated = {
          ...garden, name, environment: draft.environment, icon: draft.icon,
          label: draft.environment === 'indoor' ? 'Jardim interno' : 'Jardim externo',
        };
        await commit(replaceGarden(updated));
        return updated;
      });
    },
    updatePlant(gardenId: string, plantId: string, draft: Pick<GardenPlant, 'name' | 'subtitle'>) {
      return enqueue(async () => {
        const garden = findGarden(gardenId);
        const plant = garden.plants.find((item) => item.id === plantId);
        if (!plant) throw new Error('Planta não encontrada.');
        const name = draft.name.trim();
        if (!name) throw new Error('Informe um nome para a planta.');
        const updated = { ...plant, name, subtitle: draft.subtitle.trim() };
        await commit(replaceGarden({ ...garden, plants: garden.plants.map((item) => item.id === plantId ? updated : item) }));
        return updated;
      });
    },
    addPlantProgressPhoto(gardenId: string, plantId: string, uri: string, draft: PlantProgressDraft) {
      return enqueue(async () => {
        const garden = findGarden(gardenId);
        const plant = garden.plants.find(item => item.id === plantId);
        if (!plant) throw new Error('Planta não encontrada.');
        const normalized = normalizeProgressDraft(draft);
        const photo = await photos.save(uri);
        const entry: PlantProgressPhoto = { id: createId('progress'), uri: photo, ...normalized, source: 'user' };
        const next = { ...plant, progressPhotos: [...(plant.progressPhotos ?? []), entry] };
        await commit(replaceGarden({ ...garden, plants: garden.plants.map(item => item.id === plantId ? next : item) }), photo);
        return entry;
      });
    },
    updatePlantProgressPhoto(gardenId: string, plantId: string, photoId: string, draft: PlantProgressDraft) {
      return enqueue(async () => {
        const garden = findGarden(gardenId);
        const plant = garden.plants.find(item => item.id === plantId);
        if (!plant?.progressPhotos?.some(photo => photo.id === photoId)) throw new Error('Foto não encontrada.');
        const normalized = normalizeProgressDraft(draft);
        const next = { ...plant, progressPhotos: plant.progressPhotos.map(photo => photo.id === photoId ? { ...photo, ...normalized } : photo) };
        await commit(replaceGarden({ ...garden, plants: garden.plants.map(item => item.id === plantId ? next : item) }));
      });
    },
    deletePlantProgressPhoto(gardenId: string, plantId: string, photoId: string) {
      return enqueue(async () => {
        const garden = findGarden(gardenId);
        const plant = garden.plants.find(item => item.id === plantId);
        const photo = plant?.progressPhotos?.find(item => item.id === photoId);
        if (!plant || !photo) throw new Error('Foto não encontrada.');
        const next = { ...plant, progressPhotos: plant.progressPhotos?.filter(item => item.id !== photoId) };
        await commit(replaceGarden({ ...garden, plants: garden.plants.map(item => item.id === plantId ? next : item) }));
        if (!photoInUse(photo.uri)) await cleanupPhoto(photo.uri);
      });
    },
    setPlantWateringInterval(gardenId: string, plantId: string, days: number | undefined) {
      return enqueue(async () => {
        const garden = findGarden(gardenId);
        const plant = garden.plants.find((item) => item.id === plantId);
        if (!plant) throw new Error('Planta não encontrada.');
        if (days !== undefined && !isWateringInterval(days)) throw new Error('Escolha uma frequência entre 1 e 60 dias.');
        const { wateringIntervalDays: _previous, ...rest } = plant;
        const updated: GardenPlant = days === undefined ? rest : { ...rest, wateringIntervalDays: days };
        await commit(replaceGarden({ ...garden, plants: garden.plants.map((item) => item.id === plantId ? updated : item) }));
        return updated;
      });
    },
    setPlantLightSpot(gardenId: string, plantId: string, spot: PlantLightSpot | undefined) {
      return enqueue(async () => {
        const garden = findGarden(gardenId);
        const plant = garden.plants.find((item) => item.id === plantId);
        if (!plant) throw new Error('Planta não encontrada.');
        if (spot !== undefined && !isLightSpot(spot)) throw new Error('Escolha um local válido para a planta.');
        const { lightSpot: _previous, ...rest } = plant;
        const updated: GardenPlant = spot === undefined ? rest : { ...rest, lightSpot: spot };
        await commit(replaceGarden({ ...garden, plants: garden.plants.map((item) => item.id === plantId ? updated : item) }));
        return updated;
      });
    },
    /** Stores an AI estimate on every plant of that species that has no current one yet. */
    applyCareEstimate(estimate: CareEstimate) {
      return enqueue(async () => {
        if (!isCareEstimate(estimate)) throw new Error('Estimativa de cuidados inválida.');
        let changed = 0;
        const gardens = state.gardens.map((garden) => {
          let touched = false;
          const plants = garden.plants.map((plant) => {
            const species = plantSpeciesName(plant);
            if (!species || !sameSpecies(species, estimate.scientificName)) return plant;
            if (plant.careEstimate && sameSpecies(plant.careEstimate.scientificName, species)) return plant;
            touched = true; changed += 1;
            return { ...plant, careEstimate: estimate };
          });
          return touched ? { ...garden, plants } : garden;
        });
        if (changed) await commit(gardens);
        return changed;
      });
    },
    recordPlantCare(gardenId: string, plantId: string, careType: PlantCareType) {
      return enqueue(async () => {
        const garden = findGarden(gardenId);
        const plant = garden.plants.find((item) => item.id === plantId);
        if (!plant) throw new Error('Planta não encontrada.');
        const now = new Date();
        const record: PlantCareRecord = {
          id: createId('care'), kind: 'care',
          ...normalizeCareDraft({ careType, occurredAt: now.toISOString() }),
        };
        const day = rewardDay(now);
        const waterState = careType === 'water' ? getWaterStatus(plant, now).state : undefined;
        const pointsEarned = waterState === 'due' || waterState === 'overdue'
          ? pointsForWater(state.rewards, day, gardenId, plantId) : 0;
        const rewards = pointsEarned ? {
          ...state.rewards,
          water: [...state.rewards.water, { day, gardenId, plantId, recordId: record.id }],
        } : state.rewards;
        const updated = { ...plant, history: [...plant.history, record] };
        await commit(replaceGarden({ ...garden, plants: garden.plants.map((item) => item.id === plantId ? updated : item) }), undefined, rewards);
        return record;
      });
    },
    claimDailyBonus() {
      return enqueue(async () => {
        const now = new Date();
        if (dailyBonusStatus(state.rewards, state.gardens, now) !== 'available') {
          throw new Error('O bônus do dia não está disponível.');
        }
        await commit(state.gardens, undefined, { ...state.rewards, bonuses: [...state.rewards.bonuses, rewardDay(now)] });
      });
    },
    redeemReward(id: RewardId) {
      return enqueue(async () => {
        const reward = rewardCatalog.find((item) => item.id === id);
        if (!reward) throw new Error('Recompensa não encontrada.');
        if (state.rewards.redeemed.includes(id)) throw new Error('Você já resgatou esta recompensa.');
        if (pointBalance(state.rewards) < reward.cost) throw new Error('Você ainda precisa de mais pontos.');
        await commit(state.gardens, undefined, { ...state.rewards, redeemed: [...state.rewards.redeemed, id] });
      });
    },
    updatePlantCare(gardenId: string, plantId: string, recordId: string, draft: PlantCareDraft) {
      return enqueue(async () => {
        const garden = findGarden(gardenId);
        const plant = garden.plants.find((item) => item.id === plantId);
        if (!plant) throw new Error('Planta não encontrada.');
        const record = plant.history.find((item): item is PlantCareRecord => item.id === recordId && item.kind === 'care');
        if (!record) throw new Error('Registro de cuidado não encontrado.');
        const updated = { ...record, ...normalizeCareDraft(draft) };
        const next = { ...plant, history: plant.history.map((item) => item.id === recordId ? updated : item) };
        const gardens = replaceGarden({ ...garden, plants: garden.plants.map((item) => item.id === plantId ? next : item) });
        const rewards = record.careType === 'water' && (updated.careType !== 'water' || updated.occurredAt !== record.occurredAt)
          ? correctWaterReward(state.rewards, recordId, record.occurredAt, gardens) : state.rewards;
        await commit(gardens, undefined, rewards);
      });
    },
    deletePlantCare(gardenId: string, plantId: string, recordId: string) {
      return enqueue(async () => {
        const garden = findGarden(gardenId);
        const plant = garden.plants.find((item) => item.id === plantId);
        if (!plant) throw new Error('Planta não encontrada.');
        const record = plant.history.find((item): item is PlantCareRecord => item.id === recordId && item.kind === 'care');
        if (!record) {
          throw new Error('Registro de cuidado não encontrado.');
        }
        const next = { ...plant, history: plant.history.filter((item) => item.id !== recordId) };
        const gardens = replaceGarden({ ...garden, plants: garden.plants.map((item) => item.id === plantId ? next : item) });
        const rewards = record.careType === 'water'
          ? correctWaterReward(state.rewards, recordId, record.occurredAt, gardens) : state.rewards;
        await commit(gardens, undefined, rewards);
      });
    },
    deletePlant(gardenId: string, plantId: string) {
      return enqueue(async () => {
        const garden = findGarden(gardenId);
        const plant = garden.plants.find((item) => item.id === plantId);
        if (!plant) throw new Error('Planta não encontrada.');
        await commit(replaceGarden(recalculateGardenStats({ ...garden, plants: garden.plants.filter((item) => item.id !== plantId) })));
        for (const photo of new Set(plantPhotoReferences(plant))) {
          if (photo && !photoInUse(photo)) await cleanupPhoto(photo);
        }
      });
    },
    deleteGarden(gardenId: string) {
      return enqueue(async () => {
        const garden = findGarden(gardenId);
        const oldPhotos = new Set([garden.imageUrl, ...garden.plants.flatMap(plantPhotoReferences)]);
        await commit(state.gardens.filter((item) => item.id !== gardenId));
        for (const photo of oldPhotos) {
          if (photo && !photoInUse(photo)) await cleanupPhoto(photo);
        }
      });
    },
    addPlantToGarden(gardenId: string, item: PlantCatalogItem) {
      return enqueue(async () => {
        const garden = findGarden(gardenId);
        const plant = buildPlaceholderPlant(item);
        await commit(replaceGarden(recalculateGardenStats({ ...garden, plants: [...garden.plants, plant] })));
        return plant;
      });
    },
    savePlantIdentification(gardenId: string, candidate: PlantCandidate, photoUri: string, reviewedName: string, plantId?: string) {
      return enqueue(async () => {
        const garden = findGarden(gardenId);
        const previous = plantId ? garden.plants.find((plant) => plant.id === plantId) : undefined;
        if (plantId && !previous) throw new Error('Planta não encontrada.');
        if (!isPlantCandidate(candidate)) throw new Error('Identificação inválida. Escolha outra foto.');
        const name = reviewedName.trim();
        if (!name) throw new Error('Informe um nome para a planta.');
        const occurredAt = new Date().toISOString();
        const species: PlantSpecies = { ...candidate, source: 'plantnet', identifiedAt: occurredAt };
        const photo = await photos.save(photoUri);
        const base = previous ?? buildPlaceholderPlant({
          id: '', name, subtitle: candidate.commonName, category: 'all', categoryLabel: '', imageUrl: photo,
        });
        const plant: GardenPlant = {
          ...base, name: previous?.name ?? name, imageUrl: photo, species,
          progressPhotos: [...(base.progressPhotos ?? []), { id: createId('progress'), uri: photo, occurredAt, note: '', source: 'identification' }],
          history: [...base.history, { id: createId('identification'), kind: 'identification', occurredAt, species }],
        };
        const plants = previous ? garden.plants.map((item) => item.id === plantId ? plant : item) : [...garden.plants, plant];
        await commit(replaceGarden(recalculateGardenStats({ ...garden, plants })), photo);
        if (previous?.imageUrl && !photoInUse(previous.imageUrl)) await cleanupPhoto(previous.imageUrl);
        return plant;
      });
    },
    addAnalyzedPlantToGarden(gardenId: string, analysis: PlantAnalysisResult, photoUri: string, reviewedName?: string) {
      return enqueue(async () => {
        const garden = findGarden(gardenId);
        const name = reviewedName?.trim() ?? analysis.plantName;
        if (!name) throw new Error('Informe um nome para a planta.');
        const photo = await photos.save(photoUri);
        const plant = { ...buildAnalyzedPlant(analysis, photo), name };
        await commit(replaceGarden(recalculateGardenStats({ ...garden, plants: [...garden.plants, plant] })), photo);
        return plant;
      });
    },
    updatePlantAnalysis(gardenId: string, plantId: string, analysis: PlantAnalysisResult, photoUri?: string) {
      return enqueue(async () => {
        const garden = findGarden(gardenId);
        const plant = garden.plants.find((item) => item.id === plantId);
        if (!plant) throw new Error('Planta não encontrada.');
        const photo = photoUri ? await photos.save(photoUri) : undefined;
        const analyzed = buildAnalyzedPlant(analysis, photo ?? plant.imageUrl);
        const updated = {
          ...plant,
          ...analyzed,
          id: plant.id,
          history: [...plant.history, ...analyzed.history],
          name: plant.name,
          subtitle: plant.subtitle,
          lastAnalyzedPhotoUri: photo ?? plant.lastAnalyzedPhotoUri,
        };
        await commit(replaceGarden(recalculateGardenStats({
          ...garden,
          plants: garden.plants.map((item) => item.id === plantId ? updated : item),
        })), photo);
        if (photo) {
          const oldPhotos = new Set([plant.imageUrl, plant.lastAnalyzedPhotoUri]);
          for (const old of oldPhotos) {
            if (old && !photoInUse(old)) await cleanupPhoto(old);
          }
        }
        return updated;
      });
    },
  };
}
