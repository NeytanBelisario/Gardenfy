import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { PlantPhoto } from '../../components/PlantPhoto';
import { colors } from '../../theme/tokens';
import { getLightStatus, spotLabel } from './light';
import { plantPhotos } from './photoStorage';
import { getWaterStatus } from './watering';
import { describeNextWatering, pluralDays } from './waterPresentation';
import type { GardenPlant } from './types';

export function GardenPlantCard({ plant, onOpen }: { plant: GardenPlant; onOpen: () => void }) {
  const water = getWaterStatus(plant);
  const light = getLightStatus(plant);
  const waterLabel = water.state === 'overdue'
    ? `Atrasada há ${pluralDays(-(water.daysUntil ?? 0))}`
    : water.state === 'unknown' ? 'Definir rega' : describeNextWatering(water, undefined).title;
  const lightLabel = !light.spot ? 'Definir local'
    : light.fit === 'poor' ? 'Rever luz'
    : light.fit ? 'Luz adequada' : spotLabel(light.spot);
  const waterTone = water.state === 'overdue' ? colors.danger : water.state === 'due' ? colors.sun : colors.water;
  const lightTone = light.fit === 'poor' ? colors.danger : light.fit ? colors.accentStrong : colors.sun;
  const waterEstimated = !!water.lastWateredAt && water.plan?.source === 'species' && water.plan.referenceSource === 'ai';
  const lightEstimated = !!light.fit && light.referenceSource === 'ai';
  const estimates = [waterEstimated && 'rega', lightEstimated && 'luz'].filter(Boolean).join(' e ');
  const attribution = estimates ? `Estimativa da IA · ${estimates}` : '';

  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`Abrir cuidados de ${plant.name}. Rega: ${waterLabel}. Luz: ${lightLabel}.${attribution ? ' ' + attribution : ''}`}
      onPress={onOpen} style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
      <PlantPhoto uri={plantPhotos.resolve(plant.imageUrl)} compact style={styles.photo} label={'Foto de ' + plant.name} />
      <View style={styles.copy}>
        <Text style={styles.name} numberOfLines={2}>{plant.name}</Text>
        <View style={styles.indicators}>
          <View style={styles.indicator}>
            <Ionicons name="water" size={15} color={waterTone} />
            <Text style={[styles.status, water.state === 'overdue' && { color: waterTone }]}>{waterLabel}</Text>
          </View>
          <View style={styles.indicator}>
            <Ionicons name="sunny-outline" size={15} color={lightTone} />
            <Text style={styles.status}>{lightLabel}</Text>
          </View>
        </View>
        {attribution ? <Text style={styles.attribution}>{attribution}</Text> : null}
      </View>
      <Ionicons name="chevron-forward" size={17} color={colors.textLead} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 10, borderRadius: 16, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  photo: { width: 58, height: 58, borderRadius: 12 },
  copy: { flex: 1, gap: 4 },
  name: { color: colors.ink, fontSize: 16, fontWeight: '700' },
  indicators: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 10, rowGap: 2 },
  indicator: { flexDirection: 'row', alignItems: 'center', gap: 4, maxWidth: '100%' },
  status: { flexShrink: 1, color: colors.textSoft, fontSize: 13, lineHeight: 18 },
  attribution: { color: colors.textSoft, fontSize: 12 },
  pressed: { opacity: 0.72 },
});
