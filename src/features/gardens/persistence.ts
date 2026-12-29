import { buildAnalysisRecord, isHistoryDate } from './plantHistory';
import { recalculateGardenStats } from './models';
import { DEFAULT_GARDEN_ICON, gardenIconOptions, gardenToneOptions } from './iconNames';
import { isValidPhotoReference } from './photoStorageCore';
import type { GardenDetails } from './types';
import { isCareEstimate } from './careEstimate';
import { isPlantCandidate } from '../plant-identification/types';
import { achievementCatalog, emptyRewards, rewardCatalog, type Rewards } from './rewards';

export const GARDENS_STORAGE_KEY = '@gardenfy/gardens';
export const GARDENS_SCHEMA_VERSION = 5;

export interface GardensStorage {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isString(value: unknown): value is string {
  return typeof value === 'string';
}

function isBoolean(value: unknown) {
  return typeof value === 'boolean';
}

function isNumber(value: unknown, max = Number.MAX_VALUE) {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= max;
}

function isImage(value: unknown) {
  return isString(value) && isValidPhotoReference(value);
}

function optional(value: unknown, validate: (value: unknown) => boolean) {
  return value === undefined || validate(value);
}

function hasUniqueIds(values: { id: string }[]) {
  return new Set(values.map((value) => value.id)).size === values.length;
}

function isMetrics(value: unknown, nullable = true) {
  return Array.isArray(value) && value.every((metric) =>
    isRecord(metric) && ['light', 'water'].includes(String(metric.kind)) &&
    isString(metric.label) && (nullable && metric.value === null || isNumber(metric.value, 100))
  );
}

function isHistory(value: unknown) {
  return Array.isArray(value) && value.every((entry) => {
    if (!isRecord(entry) || !isString(entry.id) || !entry.id || !isHistoryDate(entry.occurredAt)) return false;
    if (entry.kind === 'care') return entry.careType === 'water' || entry.careType === 'fertilize';
    if (entry.kind === 'identification') return isSpecies(entry.species) && entry.species.source === 'plantnet' && entry.species.identifiedAt === entry.occurredAt;
    if (entry.kind !== 'analysis' || !isRecord(entry.snapshot)) return false;
    const snapshot = entry.snapshot;
    return isString(snapshot.plantName) && isString(snapshot.health) &&
      optional(snapshot.vitality, (value) => isNumber(value, 100)) &&
      optional(snapshot.growthDays, isNumber) && isMetrics(snapshot.metrics);
  }) && hasUniqueIds(value);
}

function isSpecies(value: unknown): value is import('../plant-identification/types').PlantSpecies {
  if (!isRecord(value) || !isString(value.scientificName) || !value.scientificName.trim() || !isString(value.commonName) || !value.commonName.trim()) return false;
  if (value.source === 'catalog') return value.confidence === undefined && value.identifiedAt === undefined;
  return value.source === 'plantnet' && isHistoryDate(value.identifiedAt) && isPlantCandidate(value);
}

export const MIN_WATERING_INTERVAL_DAYS = 1;
export const MAX_WATERING_INTERVAL_DAYS = 60;

export function isWateringInterval(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= MIN_WATERING_INTERVAL_DAYS && value <= MAX_WATERING_INTERVAL_DAYS;
}

export const lightSpots = ['sun', 'bright', 'shade'] as const;

export function isLightSpot(value: unknown): value is import('./types').PlantLightSpot {
  return lightSpots.some((spot) => spot === value);
}

function isPlant(value: unknown, nullable = true, historyRequired = true) {
  return isRecord(value) && isString(value.id) && value.id.length > 0 &&
    isString(value.name) && isString(value.subtitle) && isImage(value.imageUrl) &&
    optional(value.identifiedName, isString) &&
    optional(value.species, isSpecies) &&
    optional(value.vitality, (number) => isNumber(number, 100)) &&
    optional(value.growthDays, isNumber) &&
    optional(value.lastAnalyzedPhotoUri, isImage) &&
    optional(value.lastAnalyzedAt, (date) => isString(date) && Number.isFinite(Date.parse(date))) &&
    optional(value.wateringIntervalDays, isWateringInterval) &&
    optional(value.lightSpot, isLightSpot) &&
    optional(value.careEstimate, isCareEstimate) &&
    optional(value.progressPhotos, (photos) => Array.isArray(photos) && photos.every((photo) =>
      isRecord(photo) && isString(photo.id) && Boolean(photo.id) && isImage(photo.uri) && Boolean(photo.uri) &&
      isHistoryDate(photo.occurredAt) && isString(photo.note) && photo.note.length <= 1000 &&
      ['user', 'identification'].includes(String(photo.source))) && hasUniqueIds(photos)) &&
    isRecord(value.status) && isString(value.status.label) &&
    ['vital', 'stable', 'dry'].includes(String(value.status.tone)) && isMetrics(value.metrics, nullable) && (!historyRequired || isHistory(value.history));
}

function isGarden(value: unknown, nullable = true, historyRequired = true): value is GardenDetails {
  return isRecord(value) && isString(value.id) && value.id.length > 0 &&
    isString(value.name) && isString(value.label) && isImage(value.imageUrl) &&
    gardenIconOptions.some((icon) => icon === value.icon) &&
    ['indoor', 'outdoor'].includes(String(value.environment)) &&
    optional(value.iconCover, isBoolean) &&
    optional(value.tone, (tone) => gardenToneOptions.some((item) => item === tone)) &&
    optional(value.remindersMuted, isBoolean) &&
    optional(value.defaultLightSpot, isLightSpot) &&
    isNumber(value.plantCount) && Number.isInteger(value.plantCount) &&
    (nullable && value.vitality === null || isNumber(value.vitality, 100)) &&
    (nullable && value.averageHydration === null || isNumber(value.averageHydration, 100)) &&
    optional(value.alert, (alert) => isRecord(alert) && isString(alert.label) &&
      ['danger', 'warning'].includes(String(alert.tone))) &&
    isMetrics(value.metrics, nullable) && Array.isArray(value.plants) &&
    value.plants.every((plant) => isPlant(plant, nullable, historyRequired)) && hasUniqueIds(value.plants) &&
    value.plantCount === value.plants.length;
}

/** An icon or colour from a newer version falls back to the default instead of blocking every garden. */
function withKnownAppearance(value: unknown) {
  if (!isRecord(value)) return value;
  const { tone, ...garden } = value;
  return {
    ...garden,
    ...(gardenToneOptions.some((item) => item === tone) ? { tone } : {}),
    ...(isString(value.icon) && !gardenIconOptions.some((item) => item === value.icon) ? { icon: DEFAULT_GARDEN_ICON } : {}),
  };
}

export function serializeGardens(gardens: GardenDetails[], rewards?: Rewards) {
  if (!gardens.every((garden) => isGarden(garden)) || !hasUniqueIds(gardens)) {
    throw new Error('Os dados do jardim são inválidos e não foram salvos.');
  }
  return JSON.stringify({ version: GARDENS_SCHEMA_VERSION, gardens, rewards });
}

export function deserializeGardens(raw: string | null): GardenDetails[] {
  return deserializeGardenData(raw).gardens;
}

function readRewards(value: unknown): Rewards {
  if (value === undefined) return emptyRewards();
  const isDay = (day: unknown) => typeof day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(day);
  // Wallets saved before 1.5.5 have no achievements.
  const achievements = isRecord(value) ? value.achievements ?? [] : undefined;
  if (!isRecord(value) || !Array.isArray(achievements) || !Array.isArray(value.water) || !Array.isArray(value.bonuses) || !Array.isArray(value.redeemed) ||
    !value.water.every((entry) => isRecord(entry) && isDay(entry.day) && isString(entry.recordId) &&
      isString(entry.gardenId) && isString(entry.plantId)) ||
    new Set(value.water.map((entry) => entry.recordId)).size !== value.water.length ||
    !value.bonuses.every(isDay) || new Set(value.bonuses).size !== value.bonuses.length ||
    !value.redeemed.every((id) => rewardCatalog.some((reward) => reward.id === id)) ||
    new Set(value.redeemed).size !== value.redeemed.length ||
    !achievements.every((id) => achievementCatalog.some((item) => item.id === id)) ||
    new Set(achievements).size !== achievements.length) {
    throw new Error('Os pontos salvos estão inválidos. Seus dados foram preservados.');
  }
  return { water: value.water, bonuses: value.bonuses, redeemed: value.redeemed, achievements };
}

export function deserializeGardenData(raw: string | null): { gardens: GardenDetails[]; rewards: Rewards } {
  if (raw === null) return { gardens: [], rewards: emptyRewards() };

  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    throw new Error('Os dados salvos não puderam ser lidos. Eles foram preservados.');
  }
  if (!isRecord(data) || ![1, 2, 3, 4, GARDENS_SCHEMA_VERSION].includes(data.version as number)) {
    throw new Error('A versão dos dados salvos não é compatível com este app. Eles foram preservados.');
  }
  if (Array.isArray(data.gardens)) data.gardens = data.gardens.map(withKnownAppearance);
  if (!Array.isArray(data.gardens) || !data.gardens.every((garden) => isGarden(garden, data.version !== 1, Number(data.version) >= 3)) || !hasUniqueIds(data.gardens)) {
    throw new Error('Os dados salvos estão incompletos ou inválidos. Eles foram preservados.');
  }
  let gardens = data.gardens;
  if (data.version === 1) {
    gardens = gardens.map((garden) => recalculateGardenStats({
      ...garden,
      metrics: garden.metrics.map((metric) => ({
        ...metric, label: metric.kind === 'light' ? 'Luz' : 'Água',
      })),
      plants: garden.plants.map((plant) => ({
        ...plant,
        // Legacy catalog entries have no vitality; their zeros were placeholders.
        metrics: plant.metrics.map((metric) => ({
          ...metric,
          label: metric.kind === 'light' ? 'Luz' : 'Água',
          value: typeof plant.vitality === 'number' ? metric.value : null,
        })),
      })),
    }));
  }
  if (data.version === 1 || data.version === 2) {
    gardens = gardens.map((garden) => ({
      ...garden,
      plants: garden.plants.map((plant) => ({
        ...plant,
        // Older schemas stored only the latest analysis, not a full timeline.
        history: plant.lastAnalyzedAt
          ? [buildAnalysisRecord(plant, `analysis-${plant.id}-legacy`)]
          : [],
      })),
    }));
  }
  if (Number(data.version) < 5) {
    gardens = gardens.map(garden => ({
      ...garden,
      plants: garden.plants.map(plant => plant.progressPhotos || plant.species?.source !== 'plantnet' || !plant.species.identifiedAt || !plant.imageUrl ? plant : {
        ...plant,
        progressPhotos: [{ id: `progress-legacy-${plant.id}`, uri: plant.imageUrl, occurredAt: plant.species.identifiedAt, note: '', source: 'identification' as const }],
      }),
    }));
  }
  return { gardens, rewards: readRewards(data.rewards) };
}
