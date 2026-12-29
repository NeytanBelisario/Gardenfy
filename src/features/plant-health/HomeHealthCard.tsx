import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

import { PlantPhoto } from '../../components/PlantPhoto';
import { colors } from '../../theme/tokens';
import { plantPhotos } from '../gardens/photoStorage';
import type { GardenDetails } from '../gardens/types';
import { describeNextScan, getHealthSchedule, isHealthPending } from './healthSchedule';
import { useHealth } from './healthStore';

const COLLAPSED_COUNT = 2;

/** Plants waiting for a scan, across all gardens. Hidden when there is nothing to do. */
export function HomeHealthCard({ gardens }: { gardens: GardenDetails[] }) {
  const router = useRouter();
  const { visible, signedIn, latest } = useHealth();
  const [expanded, setExpanded] = useState(false);
  if (!visible || !signedIn) return null;
  const pending = gardens.flatMap((garden) => garden.plants.map((plant) => ({ garden, plant, schedule: getHealthSchedule(latest[plant.id]) })))
    .filter((item) => isHealthPending(item.schedule))
    .sort((a, b) => Number(a.schedule.state === 'none') - Number(b.schedule.state === 'none'));
  if (!pending.length) return null;
  return <View style={styles.card}>
    <View style={styles.header}>
      <Text accessibilityRole="header" style={styles.title}>Acompanhamento</Text>
      <Text style={styles.count}>{pending.length} {pending.length === 1 ? 'pendente' : 'pendentes'}</Text>
    </View>
    {(expanded ? pending : pending.slice(0, COLLAPSED_COUNT)).map(({ garden, plant, schedule }) => {
      const detail = `${garden.name} · ${describeNextScan(schedule)}`;
      return <Pressable key={garden.id + '-' + plant.id} accessibilityRole="button" accessibilityLabel={`${plant.name}. ${detail}. Abrir jardim`}
        onPress={() => router.push({ pathname: '/gardens/[id]', params: { id: garden.id } })} style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
        <PlantPhoto uri={plantPhotos.resolve(plant.imageUrl)} compact style={styles.photo} label={'Foto de ' + plant.name} />
        <View style={styles.copy}>
          <Text numberOfLines={1} style={styles.name}>{plant.name}</Text>
          <Text numberOfLines={2} style={styles.detail}>{detail}</Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color={colors.ink} />
      </Pressable>;
    })}
    {pending.length > COLLAPSED_COUNT ? <Pressable accessibilityRole="button" onPress={() => setExpanded(!expanded)} style={styles.more}>
      <Text style={styles.moreText}>{expanded ? 'Mostrar menos' : `Ver mais ${pending.length - COLLAPSED_COUNT}`}</Text>
      <Ionicons name={expanded ? 'chevron-up' : 'chevron-down'} size={16} color={colors.ink} />
    </Pressable> : null}
  </View>;
}

const styles = StyleSheet.create({
  card: { borderRadius: 22, padding: 16, gap: 12, backgroundColor: colors.surfaceMuted },
  header: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  title: { flexShrink: 1, color: colors.ink, fontSize: 20, fontWeight: '800' },
  count: { overflow: 'hidden', borderRadius: 14, paddingHorizontal: 12, paddingVertical: 5, backgroundColor: colors.ink, color: colors.onInk, fontSize: 13, fontWeight: '700' },
  row: { minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: 12, padding: 8, paddingRight: 12, borderRadius: 16, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
  photo: { width: 56, height: 48, borderRadius: 12 },
  copy: { flex: 1, gap: 2 },
  name: { color: colors.ink, fontSize: 16, fontWeight: '700' },
  detail: { color: colors.text, fontSize: 13, lineHeight: 18 },
  more: { minHeight: 44, flexDirection: 'row', alignSelf: 'center', alignItems: 'center', gap: 4, paddingHorizontal: 12 },
  moreText: { color: colors.ink, fontSize: 14, fontWeight: '700' },
  pressed: { opacity: 0.7 },
});
