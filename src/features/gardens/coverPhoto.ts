import * as ImagePicker from 'expo-image-picker';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { PhotoSelectionError, pickPhoto, type PhotoPicker, type PhotoSource } from '../plant-analysis/photoSelection';

/** Enough for the widest cover, and light on storage and on the account copy. */
const COVER_WIDTH = 1000;

const coverPicker: PhotoPicker = {
  requestPermission: (source) => source === 'camera' ? ImagePicker.requestCameraPermissionsAsync() : ImagePicker.requestMediaLibraryPermissionsAsync(),
  launch: (source) => {
    const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], allowsEditing: true, aspect: [7, 5], quality: 1 };
    return source === 'camera' ? ImagePicker.launchCameraAsync(options) : ImagePicker.launchImageLibraryAsync(options);
  },
};

/** Lets the person choose a photo and returns a reduced JPEG copy, or null when cancelled. */
export async function chooseCoverPhoto(source: PhotoSource): Promise<string | null> {
  const asset = await pickPhoto(coverPicker, source);
  if (!asset) return null;
  if (!asset.uri) throw new PhotoSelectionError('Não foi possível ler esta foto. Escolha outra imagem.');
  try {
    const context = ImageManipulator.manipulate(asset.uri);
    if (!asset.width || asset.width > COVER_WIDTH) context.resize({ width: COVER_WIDTH });
    const image = await context.renderAsync();
    const saved = await image.saveAsync({ compress: 0.7, format: SaveFormat.JPEG });
    return saved.uri;
  } catch {
    throw new PhotoSelectionError('Não foi possível preparar esta foto. Escolha outra imagem.');
  }
}
