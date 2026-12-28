import { deserializeGardens, serializeGardens } from './persistence';
import type { GardenDetails } from './types';

const maxBackupBytes = 8 * 1024 * 1024;
const photoToken = /^backup-photo:(0|[1-9][0-9]*)$/;
const portablePhoto = /^data:image\/(?:jpeg|png|webp|gif|heic|heif);base64,[A-Za-z0-9+/]+={0,2}$/;
const externalPhoto = (uri: string) => /^https?:\/\//i.test(uri);

export function isPortableBackupPhoto(uri: string) {
  return portablePhoto.test(uri);
}

async function mapPhotos(gardens: GardenDetails[], convert: (uri: string) => Promise<string>) {
  const mapped = new Map<string, string>();
  const image = async (uri: string) => {
    if (!uri || externalPhoto(uri)) return uri;
    const existing = mapped.get(uri);
    if (existing !== undefined) return existing;
    const result = await convert(uri);
    mapped.set(uri, result);
    return result;
  };
  const next: GardenDetails[] = [];
  for (const garden of gardens) {
    const plants: GardenDetails['plants'] = [];
    for (const plant of garden.plants) {
      const progressPhotos: NonNullable<typeof plant.progressPhotos> = [];
      for (const entry of plant.progressPhotos ?? []) progressPhotos.push({ ...entry, uri: await image(entry.uri) });
      plants.push({
        ...plant,
        imageUrl: await image(plant.imageUrl),
        lastAnalyzedPhotoUri: plant.lastAnalyzedPhotoUri ? await image(plant.lastAnalyzedPhotoUri) : undefined,
        progressPhotos: plant.progressPhotos ? progressPhotos : undefined,
      });
    }
    next.push({ ...garden, imageUrl: await image(garden.imageUrl), plants });
  }
  return next;
}

export async function makeGardenBackup(gardens: GardenDetails[], readPhoto: (uri: string) => Promise<string>) {
  const photos: string[] = [];
  let photoSize = 0;
  const snapshot = await mapPhotos(gardens, async uri => {
    const data = await readPhoto(uri);
    if (!isPortableBackupPhoto(data)) throw new Error('Uma foto não pôde ser incluída na cópia.');
    photoSize += data.length;
    if (photoSize >= maxBackupBytes) throw new Error('A cópia é grande demais para o limite atual.');
    return 'backup-photo:' + (photos.push(data) - 1);
  });
  const payload = { format: 1, data: JSON.parse(serializeGardens(snapshot)) as unknown, photos };
  if (JSON.stringify(payload).length >= maxBackupBytes) throw new Error('A cópia é grande demais para o limite atual.');
  return payload;
}

export function readGardenBackup(payload: unknown) {
  if (!payload || typeof payload !== 'object' || !('format' in payload) || payload.format !== 1
    || !('data' in payload) || !payload.data || typeof payload.data !== 'object'
    || !('photos' in payload) || !Array.isArray(payload.photos)
    || !payload.photos.every((item): item is string => typeof item === 'string' && isPortableBackupPhoto(item))) {
    throw new Error('A cópia não está em um formato compatível.');
  }
  return { gardens: deserializeGardens(JSON.stringify(payload.data)), photos: payload.photos as string[] };
}

export async function restoreBackupPhotos(
  gardens: GardenDetails[], photos: string[], writePhoto: (data: string) => Promise<string>,
) {
  return mapPhotos(gardens, async uri => {
    const index = photoToken.exec(uri)?.[1];
    const data = index !== undefined ? photos[Number(index)] : undefined;
    if (!data) throw new Error('Uma foto está faltando na cópia. Nenhum jardim foi restaurado.');
    return writePhoto(data);
  });
}
