import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { BottomSheet } from '../../components/ui/BottomSheet';
import { PlantPhoto } from '../../components/PlantPhoto';
import { PlantCareInstructions } from './PlantCareInstructions';
import type { GardenPlant } from './types';
import { colors } from '../../theme/tokens';

export function PlantInfoDialog({ plant, onClose, onReviewSpecies }: { plant: GardenPlant; onClose: () => void; onReviewSpecies: () => void }) {
  const subtitle = [plant.species?.scientificName, plant.subtitle].filter((line) => line && line !== plant.name);

  return (
    <BottomSheet closeLabel="Fechar informações da planta" onClose={onClose} header={<>
        <PlantPhoto uri={plant.imageUrl} compact style={styles.thumb} label={'Foto de ' + plant.name} />
        <View style={styles.headerCopy}>
          <Text accessibilityRole="header" style={styles.title} numberOfLines={2}>{plant.name}</Text>
          {subtitle.map((line, index) => <Text key={index} style={index === 0 && plant.species ? styles.scientific : styles.caption} numberOfLines={1}>{line}</Text>)}
        </View>
      </>}>
      {(dismiss) => <>
        <PlantCareInstructions plant={plant} />
        <Pressable accessibilityRole="button" onPress={() => dismiss(onReviewSpecies)} style={styles.review}>
          <Ionicons name="camera-outline" size={20} color={colors.accent} />
          <View style={styles.reviewCopy}>
            <Text style={styles.reviewTitle}>{plant.species ? 'Revisar espécie por foto' : 'Identificar por foto'}</Text>
            <Text style={styles.caption}>{plant.species ? 'Não parece ser esta? Tire uma foto para conferir.' : 'Descubra a espécie e receba a ficha de cuidados.'}</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color="#8a9585" />
        </Pressable>
      </>}
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  thumb: { width: 64, height: 64, borderRadius: 18 },
  headerCopy: { flex: 1, gap: 2 },
  title: { fontSize: 20, fontWeight: '800', color: colors.ink },
  scientific: { fontSize: 14, fontStyle: 'italic', color: colors.accent },
  caption: { fontSize: 13, color: colors.text },
  review: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 18, borderWidth: 1, borderColor: colors.borderStrong, backgroundColor: colors.surface },
  reviewCopy: { flex: 1, gap: 2 },
  reviewTitle: { fontSize: 15, fontWeight: '700', color: colors.ink },
});
