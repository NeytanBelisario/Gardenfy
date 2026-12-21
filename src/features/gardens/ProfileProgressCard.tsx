import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { colors } from '../../theme/tokens';
import { gardenCareCount } from './careActivity';
import { describeStreak, getStreak } from './streak';
import type { GardenDetails } from './types';

const milestones = [7, 30, 100];

export function ProfileProgressCard({ gardens, inline = false }: { gardens: GardenDetails[]; inline?: boolean }) {
  const [expanded, setExpanded] = useState(false);
  const { current, best, trackedPlants } = getStreak(gardens);
  const careCount = gardens.reduce((total, garden) => total + gardenCareCount(garden), 0);
  const achievements = [
    { title: 'Primeiro jardim', reached: gardens.length > 0 },
    { title: 'Primeira planta', reached: gardens.some((garden) => garden.plants.length > 0) },
    { title: 'Primeiro cuidado registrado', reached: careCount > 0 },
    ...milestones.map((days) => ({ title: describeStreak(days), reached: best >= days })),
  ];
  const Container = inline ? View : Card;

  return (
    <Container style={inline ? styles.inline : undefined}>
      {!inline ? <>
        <Text accessibilityRole="header" style={styles.title}>Seu progresso</Text>
        <Text style={styles.text}>{careCount === 1 ? '1 cuidado registrado' : `${careCount} cuidados registrados`}</Text>
        {trackedPlants > 0 ? <Text style={styles.text}>Sequência atual · {describeStreak(current)}. Melhor · {describeStreak(best)}.</Text> : null}
      </> : null}
      {inline ? <Pressable accessibilityRole="button" accessibilityLabel="Conquistas" accessibilityState={{ expanded }} onPress={() => setExpanded(!expanded)} style={styles.row}>
        <Ionicons name="trophy-outline" size={24} color={colors.ink} />
        <Text style={styles.rowText}>Conquistas</Text>
        <Ionicons name={expanded ? 'chevron-up' : 'chevron-forward'} size={20} color={colors.text} />
      </Pressable> : <Button label={expanded ? 'Ocultar conquistas' : 'Ver conquistas'} variant="soft" onPress={() => setExpanded(!expanded)} />}
      {expanded ? <View style={styles.list}>
        {achievements.map(({ title, reached }) => (
          <Text key={title} style={styles.text}>{title} · {reached ? 'Alcançada' : 'A alcançar'}</Text>
        ))}
      </View> : null}
    </Container>
  );
}

const styles = StyleSheet.create({
  title: { color: colors.ink, fontSize: 19, fontWeight: '700' },
  text: { color: colors.text, fontSize: 14, lineHeight: 23 },
  list: { gap: 6 },
  inline: { paddingVertical: 12, gap: 12, borderBottomWidth: 1, borderBottomColor: colors.border },
  row: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 16 },
  rowText: { flex: 1, color: colors.ink, fontSize: 17 },
});
