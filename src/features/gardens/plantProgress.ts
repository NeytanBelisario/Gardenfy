import { isHistoryDate } from './plantHistory';
import type { GardenPlant, PlantProgressDraft } from './types';

export function normalizeProgressDraft(draft: PlantProgressDraft, now = new Date()): PlantProgressDraft {
  if (!isHistoryDate(draft.occurredAt) || Date.parse(draft.occurredAt) > now.getTime()) {
    throw new Error('Informe uma data válida até o momento atual.');
  }
  const note = draft.note.trim();
  if (note.length > 1000) throw new Error('Use até 1.000 caracteres na observação.');
  return { occurredAt: draft.occurredAt, note };
}

export function progressPhotos(plant: GardenPlant) {
  return [...(plant.progressPhotos ?? [])].sort((a, b) => Date.parse(a.occurredAt) - Date.parse(b.occurredAt) || a.id.localeCompare(b.id));
}

export function plantPhotoReferences(plant: GardenPlant) {
  return [plant.imageUrl, plant.lastAnalyzedPhotoUri, ...(plant.progressPhotos ?? []).map(photo => photo.uri)].filter((uri): uri is string => Boolean(uri));
}
