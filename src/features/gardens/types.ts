import type { GardenIconName, GardenTone } from './iconNames';
import type { PlantSpecies } from '../plant-identification/types';
import type { CareEstimate } from './careEstimate';

export type GardenMetricKind = 'light' | 'water';

export type GardenMetric = {
  kind: GardenMetricKind;
  label: string;
  value: number | null;
};

export type PlantHealthTone = 'vital' | 'stable' | 'dry';

export type PlantLightSpot = 'sun' | 'bright' | 'shade';

export type GardenPlant = {
  id: string;
  name: string;
  subtitle: string;
  imageUrl: string;
  identifiedName?: string;
  species?: PlantSpecies;
  vitality?: number;
  growthDays?: number;
  lastAnalyzedPhotoUri?: string;
  lastAnalyzedAt?: string;
  /** User-chosen watering frequency in days; overrides the species reference. */
  wateringIntervalDays?: number;
  /** Where the user keeps the plant; compared with the species light preference. */
  lightSpot?: PlantLightSpot;
  /** AI species reference, used only when there is no curated profile. Not a measurement. */
  careEstimate?: CareEstimate;
  status: {
    label: string;
    tone: PlantHealthTone;
  };
  metrics: GardenMetric[];
  history: PlantHistoryEntry[];
  progressPhotos?: PlantProgressPhoto[];
};

export type PlantProgressPhoto = {
  id: string;
  uri: string;
  occurredAt: string;
  note: string;
  source: 'user' | 'identification';
};

export type PlantProgressDraft = Pick<PlantProgressPhoto, 'occurredAt' | 'note'>;

export type PlantAnalysisResult = {
  plantName: string;
  health: 'Excelente' | 'Boa' | 'Regular' | 'Ruim' | 'Critica';
  vitality: number;
  water: number;
  light: number;
  growthDays: number;
};

export type PlantCareType = 'water' | 'fertilize';

export type PlantCareRecord = {
  id: string;
  kind: 'care';
  careType: PlantCareType;
  occurredAt: string;
};

export type PlantAnalysisRecord = {
  id: string;
  kind: 'analysis';
  occurredAt: string;
  snapshot: {
    plantName: string;
    health: string;
    vitality?: number;
    growthDays?: number;
    metrics: GardenMetric[];
  };
};

export type PlantIdentificationRecord = {
  id: string;
  kind: 'identification';
  occurredAt: string;
  species: PlantSpecies;
};

export type PlantHistoryEntry = PlantCareRecord | PlantAnalysisRecord | PlantIdentificationRecord;
export type PlantCareDraft = Pick<PlantCareRecord, 'careType' | 'occurredAt'>;

export type PlantCatalogCategory =
  | 'all'
  | 'ferns'
  | 'succulents'
  | 'foliage'
  | 'small-trees'
  | 'resilient';

export type PlantCatalogItem = {
  id: string;
  scientificName?: string;
  name: string;
  subtitle: string;
  categoryLabel: string;
  category: PlantCatalogCategory;
  imageUrl: string;
  /** Other names people search for. */
  aliases?: string[];
};

export type GardenAlert = {
  label: string;
  tone: 'danger' | 'warning';
};

export type GardenEnvironment = 'indoor' | 'outdoor';

export type GardenIcon = GardenIconName;

/** Optional choices of the person; absent means the default behaviour. */
export type GardenPreferences = {
  /** Shows the icon even when there is a plant photo that could be the cover. */
  iconCover?: boolean;
  /** Background colour of the icon. */
  tone?: GardenTone;
  /** Leaves this garden out of the daily watering reminder. */
  remindersMuted?: boolean;
  /** Given to plants added from now on. */
  defaultLightSpot?: PlantLightSpot;
};

export type GardenSummary = GardenPreferences & {
  id: string;
  name: string;
  label: string;
  plantCount: number;
  vitality: number | null;
  imageUrl: string;
  icon: GardenIcon;
  environment: GardenEnvironment;
  alert?: GardenAlert;
  metrics: GardenMetric[];
};

export type GardenDetails = GardenSummary & {
  averageHydration: number | null;
  plants: GardenPlant[];
};

export type CreateGardenDraft = GardenPreferences & {
  name: string;
  environment: GardenEnvironment;
  icon: GardenIcon;
};
