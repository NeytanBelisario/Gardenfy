import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import { AppHeader } from '../../components/shell/AppHeader';
import { Button } from '../../components/ui/Button';
import { PlantPhoto } from '../../components/PlantPhoto';
import { colors } from '../../theme/tokens';
import { useGardenDetails } from './store';
import { progressPhotos } from './plantProgress';
import { plantPhotos } from './photoStorage';
import { ProgressPhotoDialog } from './ProgressPhotoDialog';
import { formatHistoryDate } from './plantHistory';
import type { PlantProgressPhoto } from './types';

export function PlantEvolutionScreen() {
  const router = useRouter();
  const { id, plantId } = useLocalSearchParams<{ id: string; plantId: string }>();
  const garden = useGardenDetails(id);
  const plant = garden?.plants.find(item => item.id === plantId);
  const photos = plant ? progressPhotos(plant) : [];
  const [action, setAction] = useState<{ photo?: PlantProgressPhoto; deleting?: boolean }>();
  const [comparison, setComparison] = useState<string[]>([]);
  const selected = photos.filter(photo => comparison.includes(photo.id));
  const compare = (photoId: string) => setComparison(current => current.includes(photoId) ? current.filter(item => item !== photoId) : [...current.slice(-1), photoId]);
  const back = () => router.replace({ pathname: '/gardens/[id]/plants/[plantId]', params: { id, plantId } });
  return <View style={styles.screen}>
    <AppHeader title="Evolução" mode="back" onPressLeading={back} />
    <ScrollView contentContainerStyle={styles.content}>
      {plant ? <>
        <Text accessibilityRole="header" style={styles.title}>{plant.name}</Text>
        <Text style={styles.text}>Registre fotos ao longo do tempo e compare as mudanças que você observou.</Text>
        <Button label="Registrar evolução" icon="camera-outline" onPress={() => setAction({})} />
        {selected.length === 2 ? <View style={styles.comparison}>
          <Text accessibilityRole="header" style={styles.heading}>Antes e depois</Text>
          <View style={styles.comparisonRow}>{selected.map(photo => <View key={photo.id} style={styles.comparisonItem}>
            <PlantPhoto uri={plantPhotos.resolve(photo.uri)} style={styles.comparePhoto} />
            <Text style={styles.caption}>{new Date(photo.occurredAt).toLocaleDateString('pt-BR')}</Text>
          </View>)}</View>
          <Text style={styles.text}>Ângulo e iluminação podem mudar a aparência. Esta comparação mostra suas fotos.</Text>
        </View> : photos.length >= 2 ? <Text style={styles.text}>Marque duas fotos para comparar lado a lado.</Text> : null}
        {!photos.length ? <View style={styles.empty}><Ionicons name="images-outline" size={42} color={colors.accent} /><Text style={styles.heading}>Comece sua linha do tempo</Text><Text style={styles.text}>Faça o primeiro registro com uma foto atual da sua planta. Cada foto terá data e observação.</Text></View> : [...photos].reverse().map(photo => <View key={photo.id} style={styles.card}>
          <Pressable accessibilityRole="checkbox" accessibilityLabel={'Comparar foto de ' + formatHistoryDate(photo.occurredAt)} accessibilityState={{ checked: comparison.includes(photo.id) }} onPress={() => compare(photo.id)}>
            <PlantPhoto uri={plantPhotos.resolve(photo.uri)} style={styles.photo} />
            <View style={styles.dateRow}><Text style={styles.heading}>{formatHistoryDate(photo.occurredAt)}</Text><Ionicons name={comparison.includes(photo.id) ? 'checkbox' : 'square-outline'} size={24} color={colors.accent} /></View>
          </Pressable>
          {photo.note ? <Text style={styles.text}>{photo.note}</Text> : null}
          <View style={styles.actions}>
            <Button label="Editar registro" variant="soft" onPress={() => setAction({ photo })} />
            <Button label="Excluir foto" variant="secondary" onPress={() => setAction({ photo, deleting: true })} />
          </View>
        </View>)}
      </> : <Text style={styles.text}>Planta não encontrada. Volte ao jardim para continuar.</Text>}
    </ScrollView>
    {action && plant ? <ProgressPhotoDialog key={action.photo?.id ?? 'new'} gardenId={id} plantId={plantId} photo={action.photo} deleting={action.deleting} onClose={() => setAction(undefined)} /> : null}
  </View>;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { width: '100%', maxWidth: 720, alignSelf: 'center', padding: 20, paddingBottom: 48, gap: 18 },
  title: { color: colors.ink, fontSize: 26, fontWeight: '700' },
  heading: { flexShrink: 1, color: colors.ink, fontSize: 17, fontWeight: '600' },
  text: { color: colors.text, fontSize: 15, lineHeight: 23 },
  caption: { color: colors.text, fontSize: 13 },
  card: { padding: 14, borderRadius: 22, gap: 14, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  photo: { width: '100%', height: 230 },
  dateRow: { paddingTop: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  empty: { gap: 16, padding: 24, backgroundColor: colors.surfaceMuted, borderRadius: 22 },
  comparison: { padding: 14, borderRadius: 22, gap: 14, backgroundColor: colors.surfaceMuted },
  comparisonRow: { flexDirection: 'row', gap: 10 },
  comparisonItem: { flex: 1, gap: 8 },
  comparePhoto: { height: 170, width: '100%' },
});
