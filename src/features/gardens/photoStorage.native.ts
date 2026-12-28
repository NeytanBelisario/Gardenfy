import { Directory, File, Paths } from 'expo-file-system';

import { createManagedPhotoStorage } from './photoStorageCore';
import { createId } from './ids';

function photoDirectory() {
  return new Directory(Paths.document, 'gardenfy-photos');
}

export const plantPhotos = createManagedPhotoStorage({
  directoryUri: () => photoDirectory().uri,
  async copy(sourceUri, filename) {
    const directory = photoDirectory();
    directory.create({ idempotent: true, intermediates: true });
    new File(sourceUri).copy(new File(directory, filename));
  },
  async remove(filename) {
    const file = new File(photoDirectory(), filename);
    if (file.exists) file.delete();
  },
});

export async function readBackupPhoto(reference: string) {
  if (reference.startsWith('data:image/')) return reference;
  if (!reference.startsWith('gardenfy-photo:')) throw new Error('Uma foto local não pôde ser lida.');
  const file = new File(plantPhotos.resolve(reference));
  if (!file.exists || file.size > 6 * 1024 * 1024) throw new Error('Uma foto está indisponível ou é grande demais para a cópia.');
  const extension = file.uri.split('.').pop()?.toLowerCase();
  const mime = extension === 'jpg' ? 'jpeg' : extension;
  return 'data:image/' + mime + ';base64,' + await file.base64();
}

export async function saveBackupPhoto(data: string) {
  const image = /^data:image\/(jpeg|png|webp|gif|heic|heif);base64,(.+)$/.exec(data);
  if (!image) throw new Error('Uma foto da cópia é inválida.');
  const directory = photoDirectory();
  const filename = createId('photo') + '.' + (image[1] === 'jpeg' ? 'jpg' : image[1]);
  const file = new File(directory, filename);
  try {
    directory.create({ idempotent: true, intermediates: true });
    file.create();
    file.write(image[2], { encoding: 'base64' });
    return 'gardenfy-photo:' + filename;
  } catch (error) {
    if (file.exists) file.delete();
    throw error;
  }
}
