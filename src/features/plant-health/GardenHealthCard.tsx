import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { colors } from '../../theme/tokens';
import type { GardenDetails } from '../gardens/types';
import { getHealthSchedule, getScanOffer, isHealthPending } from './healthSchedule';
import { useHealth } from './healthStore';

/** How many plants of the garden have a recent analysis, and what the next one costs. */
export function GardenHealthCard({ garden }: { garden: GardenDetails }) {
  const { visible, signedIn, latest, access } = useHealth();
  if (!visible || !signedIn || !access || !garden.plants.length) return null;
  const total = garden.plants.length;
  const done = garden.plants.filter((plant) => !isHealthPending(getHealthSchedule(latest[plant.id]))).length;
  return <View style={styles.card}>
    <Text accessibilityRole="header" style={styles.title}>Acompanhamento das plantas</Text>
    <Text style={styles.text}>{done} de {total} {total === 1 ? 'planta' : 'plantas'} com análise em dia</Text>
    <View accessible={false} style={styles.track}><View style={[styles.fill, { width: `${done / total * 100}%` }]} /></View>
    <Text style={styles.text}>{getScanOffer(access).label}</Text>
  </View>;
}

const styles = StyleSheet.create({
  card: { borderRadius: 16, padding: 16, gap: 8, backgroundColor: colors.surfaceMuted },
  title: { color: colors.ink, fontSize: 17, fontWeight: '700' },
  text: { color: colors.text, fontSize: 13, lineHeight: 18 },
  track: { height: 6, borderRadius: 3, overflow: 'hidden', backgroundColor: colors.borderStrong },
  fill: { height: 6, borderRadius: 3, backgroundColor: colors.accent },
});
