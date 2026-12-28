import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { Button } from '../../components/ui/Button';
import { PlantPhoto } from '../../components/PlantPhoto';
import { colors } from '../../theme/tokens';
import { progressPhotos } from './plantProgress';
import { careStatistics } from './careAgenda';
import { plantPhotos } from './photoStorage';
import { ProgressPhotoDialog } from './ProgressPhotoDialog';
import { formatHistoryDate } from './plantHistory';
import type { GardenDetails, GardenPlant, PlantProgressPhoto } from './types';

const photoDate = (photo: PlantProgressPhoto) => new Date(photo.occurredAt).toLocaleDateString('pt-BR');

export function PlantEvolution({ garden, plant, startWithPhoto = false }: { garden: GardenDetails; plant: GardenPlant; startWithPhoto?: boolean }) {
  const photos = progressPhotos(plant);
  const stats = careStatistics([{ ...garden, plants: [plant] }]);
  const [action, setAction] = useState<{ photo?: PlantProgressPhoto; deleting?: boolean } | undefined>(() => startWithPhoto ? {} : undefined);
  const [photoMenu, setPhotoMenu] = useState<string>();
  const [comparison, setComparison] = useState<string[]>([]);
  const [comparing, setComparing] = useState(false);
  const selected = photos.filter(photo => comparison.includes(photo.id));
  const togglePhoto = (photoId: string) => setComparison(current => current.includes(photoId)
    ? current.filter(item => item !== photoId)
    : [...current.filter(id => photos.some(photo => photo.id === id)).slice(-1), photoId]);

  if (comparing && selected.length === 2) {
    return <View style={styles.comparison}>
      <Text accessibilityRole="header" style={styles.heading}>Antes e depois</Text>
      <View style={styles.comparisonRow}>{selected.map((photo, index) => {
        const label = index === 0 ? 'Antes' : 'Depois';
        return <View key={photo.id} style={styles.comparisonItem}>
          <PlantPhoto uri={plantPhotos.resolve(photo.uri)} style={styles.comparePhoto} label={label + ', ' + photoDate(photo)} />
          <Text style={styles.heading}>{label}</Text>
          <Text style={styles.caption}>{photoDate(photo)}</Text>
        </View>;
      })}</View>
      <Text style={styles.text}>Ângulo e iluminação podem mudar a aparência.</Text>
      <Button label="Voltar aos registros" icon="images-outline" variant="secondary" onPress={() => setComparing(false)} />
    </View>;
  }

  return <View style={styles.section}>
    <Text style={styles.text}>Últimos 7 dias · {stats.water} regas e {stats.fertilize} adubações</Text>
    <Button label="Registrar evolução" icon="camera-outline" onPress={() => setAction({})} />
    {photos.length >= 2 ? <Button label="Comparar primeira e última" icon="images-outline" variant="secondary"
      onPress={() => {
        setPhotoMenu(undefined);
        setComparison([photos[0].id, photos[photos.length - 1].id]);
        setComparing(true);
      }} /> : null}
    {!photos.length ? <View style={styles.empty}>
      <Ionicons name="images-outline" size={32} color={colors.accent} />
      <Text style={styles.heading}>Comece sua linha do tempo</Text>
      <Text style={styles.text}>Registre uma foto da sua planta com data e observação.</Text>
    </View> : <>
      <Text accessibilityRole="header" style={styles.heading}>Registros</Text>
      <Text style={styles.text}>{photos.length} {photos.length === 1 ? 'foto' : 'fotos · Selecione duas para comparar'}</Text>
      {selected.length === 2 ? <Button label="Comparar fotos selecionadas" onPress={() => { setPhotoMenu(undefined); setComparing(true); }} /> : null}
      <View style={styles.grid}>{[...photos].reverse().map(photo => {
        const checked = comparison.includes(photo.id);
        return <View key={photo.id} style={styles.card}>
          <Pressable accessibilityRole={photos.length > 1 ? 'checkbox' : 'button'}
            accessibilityLabel={(photos.length > 1 ? 'Selecionar foto de ' : 'Editar foto de ') + formatHistoryDate(photo.occurredAt)}
            accessibilityState={photos.length > 1 ? { checked } : undefined}
            onPress={() => photos.length > 1 ? togglePhoto(photo.id) : setAction({ photo })}>
            <PlantPhoto uri={plantPhotos.resolve(photo.uri)} compact style={styles.thumbnail} />
            {photos.length > 1 ? <View style={styles.check}>
              <Ionicons name={checked ? 'checkmark-circle' : 'ellipse-outline'} size={23} color={colors.ink} />
            </View> : null}
          </Pressable>
          <View style={styles.photoFooter}>
            <Text style={styles.date}>{photoDate(photo)}</Text>
            <Pressable accessibilityRole="button" accessibilityLabel={'Opções da foto de ' + formatHistoryDate(photo.occurredAt)}
              accessibilityState={{ expanded: photoMenu === photo.id }}
              onPress={() => setPhotoMenu(current => current === photo.id ? undefined : photo.id)} style={styles.iconButton}>
              <Ionicons name="ellipsis-horizontal" size={21} color={colors.ink} />
            </Pressable>
          </View>
          {photo.note ? <Text style={styles.caption} numberOfLines={2}>{photo.note}</Text> : null}
          {photoMenu === photo.id ? <View style={styles.photoMenu}>
            <Pressable accessibilityRole="button" onPress={() => { setPhotoMenu(undefined); setAction({ photo }); }} style={styles.menuRow}>
              <Text style={styles.menuLabel}>Editar registro</Text>
            </Pressable>
            <Pressable accessibilityRole="button" onPress={() => { setPhotoMenu(undefined); setAction({ photo, deleting: true }); }} style={styles.menuRow}>
              <Text style={[styles.menuLabel, styles.deleteLabel]}>Excluir foto</Text>
            </Pressable>
          </View> : null}
        </View>;
      })}</View>
    </>}
    {action ? <ProgressPhotoDialog key={action.photo?.id ?? 'new'} gardenId={garden.id} plantId={plant.id} photo={action.photo} deleting={action.deleting} onClose={() => setAction(undefined)} /> : null}
  </View>;
}

const styles = StyleSheet.create({
  section: { gap: 12 },
  heading: { flexShrink: 1, color: colors.ink, fontSize: 17, fontWeight: '700' },
  text: { color: colors.text, fontSize: 14, lineHeight: 21 },
  caption: { color: colors.textSoft, fontSize: 13 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 12 },
  card: { width: '48%', padding: 8, borderWidth: 1, borderColor: colors.border, borderRadius: 14, backgroundColor: colors.surface, gap: 5 },
  thumbnail: { width: '100%', aspectRatio: 1, borderRadius: 10 },
  check: { position: 'absolute', right: 5, top: 5, width: 28, height: 28, alignItems: 'center', justifyContent: 'center', borderRadius: 14, backgroundColor: colors.surface },
  date: { flex: 1, color: colors.ink, fontSize: 13, fontWeight: '700' },
  photoFooter: { flexDirection: 'row', alignItems: 'center' },
  iconButton: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  photoMenu: { borderTopWidth: 1, borderTopColor: colors.border },
  menuRow: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 4 },
  menuLabel: { color: colors.ink, fontSize: 13, fontWeight: '600' },
  deleteLabel: { color: colors.danger },
  empty: { gap: 10, padding: 18, backgroundColor: colors.surfaceMuted, borderRadius: 16 },
  comparison: { padding: 14, borderRadius: 16, gap: 14, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  comparisonRow: { flexDirection: 'row', gap: 10 },
  comparisonItem: { flex: 1, gap: 6 },
  comparePhoto: { aspectRatio: 0.9, width: '100%', borderRadius: 12 },
});
