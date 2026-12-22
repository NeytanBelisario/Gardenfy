import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../theme/tokens';
import { describeWaterStatus, describeWateringPlan, type WaterStatus } from './watering';
import { getCycleSegments, getWateringCycle, relativeDay } from './wateringCycle';
import { CycleTimer } from './CycleTimer';
import { describeNextWatering, pluralDays as days, waterStateColors } from './waterPresentation';

export function PlantWateringCard({ status, busy, loading, onAdjust, onWater }: {
  status: WaterStatus; busy: boolean; loading: boolean; onAdjust: () => void; onWater: () => void;
}) {
  const cycle = getWateringCycle(status);
  const next = describeNextWatering(status, cycle?.due, loading);
  const { tone } = waterStateColors(status.state);
  const timer = cycle && status.lastWateredAt ? getCycleSegments(cycle, status.lastWateredAt) : undefined;
  // Weekday names only fit while there are few segments.
  const dayLabels = timer && timer.unitDays === 1 && timer.segments.length <= 10;
  const ai = status.plan?.source === 'species' && status.plan.referenceSource === 'ai';
  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <View style={styles.iconTile}><Ionicons name="water-outline" size={25} color={colors.water} /></View>
        <View style={styles.copy}>
          <Text style={styles.eyebrow}>Próxima rega</Text>
          <Text accessibilityRole="header" style={[styles.title, { color: tone }]}>{next.title}</Text>
          {next.line ? <Text style={styles.date}>{next.line}</Text> : null}
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="Ajustar frequência de rega" disabled={busy} onPress={onAdjust} hitSlop={4} style={({ pressed }) => [styles.adjust, pressed && styles.pressed]}>
          <Ionicons name="options-outline" size={24} color={colors.ink} />
        </Pressable>
      </View>

      {status.plan ? <View style={styles.cycle}>
        <Pressable accessibilityRole="button" accessibilityLabel={'Ciclo de rega. ' + describeWateringPlan(status.plan)} disabled={busy} onPress={onAdjust} style={({ pressed }) => [styles.row, styles.cycleButton, pressed && styles.pressed]}>
          <View style={styles.cycleCopy}>
            <Text style={styles.cycleTitle}>Ciclo de rega</Text>
            {ai ? <Text style={styles.aiBadge}>Estimativa da IA</Text> : null}
          </View>
          <View style={styles.interval}>
            <Text style={styles.caption}>A cada {days(status.plan.intervalDays)}</Text>
            <Ionicons name="chevron-forward" size={17} color={colors.ink} />
          </View>
        </Pressable>
        {cycle && timer ? <>
          <CycleTimer segments={timer.segments} tone={tone} labels={!!dayLabels} accessibilityLabel={'Progresso do ciclo. ' + describeWaterStatus(status)} />
          <View style={styles.row}>
            <Text style={styles.caption}>Última rega · <Text style={styles.captionStrong}>{relativeDay(new Date(status.lastWateredAt!))}</Text></Text>
            <Text style={styles.caption}>Próxima · <Text style={styles.captionStrong}>{relativeDay(cycle.due)}</Text></Text>
          </View>
        </> : null}
      </View> : null}

      <Pressable accessibilityRole="button" accessibilityLabel="Registrar rega" accessibilityState={{ disabled: busy, busy }} disabled={busy} onPress={onWater} style={({ pressed }) => [styles.primary, (busy || pressed) && styles.pressed]}>
        <Ionicons name="water-outline" size={22} color={colors.onInk} /><Text style={styles.primaryText}>{busy ? 'Salvando…' : 'Registrar rega'}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { padding: 14, gap: 12, borderRadius: 16, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  header: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  iconTile: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.waterTint },
  copy: { flex: 1, gap: 2 },
  eyebrow: { color: colors.textSoft, fontSize: 14 },
  title: { fontSize: 22, fontWeight: '800', letterSpacing: -0.4, flexShrink: 1 },
  date: { color: colors.text, fontSize: 13, lineHeight: 18 },
  adjust: { width: 44, height: 48, alignItems: 'center', justifyContent: 'center' },
  cycle: { borderTopWidth: 1, borderTopColor: colors.border, gap: 8 },
  cycleButton: { minHeight: 48, paddingVertical: 4 },
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  cycleCopy: { flexShrink: 1, gap: 2, alignItems: 'flex-start' },
  interval: { flexDirection: 'row', alignItems: 'center', gap: 4, flexShrink: 1 },
  cycleTitle: { color: colors.ink, fontSize: 15, fontWeight: '700' },
  caption: { color: colors.textSoft, fontSize: 13, flexShrink: 1 },
  captionStrong: { color: colors.ink, fontWeight: '700' },
  aiBadge: { overflow: 'hidden', color: colors.ai, backgroundColor: colors.aiTint, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3, fontSize: 12, fontWeight: '700' },
  primary: { minHeight: 48, paddingHorizontal: 12, paddingVertical: 6, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 10, backgroundColor: colors.ink },
  primaryText: { color: colors.onInk, fontSize: 17, fontWeight: '700', flexShrink: 1 },
  pressed: { opacity: 0.7 },
});
