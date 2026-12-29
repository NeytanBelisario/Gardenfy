import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { PlantPhoto } from '../../components/PlantPhoto';
import { openHealthSheet } from '../../components/shell/shellUiStore';
import { colors } from '../../theme/tokens';
import { describeLastScan, describeNextScan, getHealthSchedule } from '../plant-health/healthSchedule';
import { useHealth } from '../plant-health/healthStore';
import { HealthBar, ScanButton } from '../plant-health/healthUi';
import { getLightStatus, spotLabel } from './light';
import { plantPhotos } from './photoStorage';
import { describeWaterStatus, getWaterStatus } from './watering';
import type { GardenPlant } from './types';

export function GardenPlantCard({ gardenId, plant, onOpen }: { gardenId: string; plant: GardenPlant; onOpen: () => void }) {
  const health = useHealth();
  const schedule = getHealthSchedule(health.latest[plant.id]);
  const tracking = health.visible && health.signedIn;
  const scanLabel = tracking ? ` ${describeNextScan(schedule)}. ${describeLastScan(schedule)}.` : '';
  const water = getWaterStatus(plant);
  const light = getLightStatus(plant);
  const waterLabel = water.state === 'unknown' ? 'Definir rega' : describeWaterStatus(water);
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
    <View style={styles.card}>
    <Pressable accessibilityRole="button" accessibilityLabel={`Abrir cuidados de ${plant.name}. Rega: ${waterLabel}. Luz: ${lightLabel}.${scanLabel}${attribution ? ' ' + attribution : ''}`}
      onPress={onOpen} style={({ pressed }) => [styles.open, pressed && styles.pressed]}>
      <PlantPhoto uri={plantPhotos.resolve(plant.imageUrl)} compact style={styles.photo} label={'Foto de ' + plant.name} />
      <View style={styles.copy}>
        <Text style={styles.name} numberOfLines={2}>{plant.name}</Text>
        {tracking ? <>
          <Text style={[styles.scan, schedule.state === 'due' && styles.scanDue]}>{describeNextScan(schedule)}</Text>
          {schedule.state !== 'none' ? <><Text style={styles.status}>{describeLastScan(schedule)}</Text><HealthBar progress={schedule.progress} /></> : null}
        </> : null}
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
      {health.visible ? null : <Ionicons name="chevron-forward" size={17} color={colors.textLead} />}
    </Pressable>
    {health.visible ? <ScanButton label={'Escanear ' + plant.name} onPress={() => openHealthSheet({ gardenId, plantId: plant.id, view: 'scan' })} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 16, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  open: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 },
  scan: { alignSelf: 'flex-start', overflow: 'hidden', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3, backgroundColor: colors.surfaceMuted, color: colors.ink, fontSize: 12, fontWeight: '700' },
  scanDue: { backgroundColor: colors.sunTint, color: colors.sun },
  photo: { width: 72, height: 72, borderRadius: 12 },
  copy: { flex: 1, gap: 4 },
  name: { color: colors.ink, fontSize: 16, fontWeight: '700' },
  indicators: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 10, rowGap: 2 },
  indicator: { flexDirection: 'row', alignItems: 'center', gap: 4, maxWidth: '100%' },
  status: { flexShrink: 1, color: colors.textSoft, fontSize: 13, lineHeight: 18 },
  attribution: { color: colors.textSoft, fontSize: 12 },
  pressed: { opacity: 0.72 },
});
