import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { PlantPhoto } from '../../components/PlantPhoto';
import { colors } from '../../theme/tokens';
import { lastPlantCare } from './careActivity';
import { plantPhotos } from './photoStorage';
import { getWaterStatus } from './watering';
import { careSummary } from './waterPresentation';
import type { GardenPlant } from './types';

export function GardenPlantCard({ plant, onOpen }: { plant: GardenPlant; onOpen: () => void }) {
  const water = getWaterStatus(plant);
  const summary = careSummary[water.state];
  const started = water.lastWateredAt || lastPlantCare(plant, 'fertilize');
  const status = started ? summary.label : 'Cuidados ainda não iniciados';
  const urgent = water.state === 'due' || water.state === 'overdue';

  return (
    <Pressable accessibilityRole="button" accessibilityLabel={'Abrir cuidados de ' + plant.name + '. ' + status}
      onPress={onOpen} style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
      <PlantPhoto uri={plantPhotos.resolve(plant.imageUrl)} compact style={styles.photo} label={'Foto de ' + plant.name} />
      <View style={styles.copy}>
        <Text style={styles.name} numberOfLines={2}>{plant.name}</Text>
        <Text style={[styles.status, urgent && { color: summary.color }]}>{status}</Text>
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
  status: { color: colors.textSoft, fontSize: 13, lineHeight: 18 },
  pressed: { opacity: 0.72 },
});
