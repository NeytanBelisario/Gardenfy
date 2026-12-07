import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { colors } from '../../theme/tokens';
import { gardenCareCount } from './careActivity';
import { describeStreak, getStreak } from './streak';
import type { GardenDetails } from './types';

const milestones = [7, 30, 100];

export function ProfileProgressCard({ gardens }: { gardens: GardenDetails[] }) {
  const [expanded, setExpanded] = useState(false);
  const { current, best, trackedPlants } = getStreak(gardens);
  const careCount = gardens.reduce((total, garden) => total + gardenCareCount(garden), 0);
  const achievements = [
    { title: 'Primeiro jardim', reached: gardens.length > 0 },
    { title: 'Primeira planta', reached: gardens.some((garden) => garden.plants.length > 0) },
    { title: 'Primeiro cuidado registrado', reached: careCount > 0 },
    ...milestones.map((days) => ({ title: describeStreak(days), reached: best >= days })),
  ];

  return (
    <Card>
      <Text accessibilityRole="header" style={styles.title}>Seu progresso</Text>
      <Text style={styles.text}>{careCount === 1 ? '1 cuidado registrado' : `${careCount} cuidados registrados`}</Text>
      {trackedPlants > 0 ? <Text style={styles.text}>Sequência atual · {describeStreak(current)}. Melhor · {describeStreak(best)}.</Text> : null}
      <Button label={expanded ? 'Ocultar conquistas' : 'Ver conquistas'} variant="soft" onPress={() => setExpanded(!expanded)} />
      {expanded ? <View style={styles.list}>
        {achievements.map(({ title, reached }) => (
          <Text key={title} style={styles.text}>{title} · {reached ? 'Alcançada' : 'A alcançar'}</Text>
        ))}
      </View> : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  title: { color: colors.ink, fontSize: 19, fontWeight: '700' },
  text: { color: colors.text, fontSize: 14, lineHeight: 23 },
  list: { gap: 6 },
});
