import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { openHealthSheet } from '../../components/shell/shellUiStore';
import { Button } from '../../components/ui/Button';
import { colors } from '../../theme/tokens';
import { conditionTitles, describeLastScan, describeNextScan, getHealthSchedule, getScanOffer } from './healthSchedule';
import { refreshHealth, useHealth } from './healthStore';
import { AiBadge, HealthBar } from './healthUi';

const shortDate = (date: Date) => date.toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' });

export function PlantHealthCard({ gardenId, plantId, plantName, disabled }: { gardenId: string; plantId: string; plantName: string; disabled?: boolean }) {
  const { status, visible, signedIn, access, latest: all } = useHealth();
  const latest = all[plantId];
  if (!visible || !access) {
    if (status === 'loading') return null;
    return <View style={styles.card}>
      <Text accessibilityRole="header" style={styles.title}>Saúde</Text>
      <Text style={styles.text}>{status === 'off' ? 'Em breve' : 'Não foi possível consultar suas análises.'}</Text>
      {status === 'error' ? <Button label="Tentar novamente" variant="secondary" onPress={() => { void refreshHealth(); }} /> : null}
    </View>;
  }
  const schedule = getHealthSchedule(latest);
  return <>
    <View style={styles.card}>
      <View style={styles.top}>
        <View style={styles.tile}><Ionicons name="heart-outline" size={24} color={colors.accentStrong} /></View>
        <View style={styles.copy}>
          <Text accessibilityRole="header" style={styles.title}>Saúde</Text>
          <Text style={styles.text}>{describeLastScan(schedule)}</Text>
          <Text style={styles.text}>{signedIn ? getScanOffer(access).label : `${access.freeRemaining} grátis/mês, com conta`}</Text>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel={`Analisar ${plantName} por foto`} accessibilityState={{ disabled: !!disabled }} disabled={disabled}
          onPress={() => openHealthSheet({ gardenId, plantId, view: 'scan' })} style={({ pressed }) => [styles.action, (pressed || disabled) && styles.pressed]}>
          <Ionicons name="scan-outline" size={18} color={colors.accentStrong} />
          <Text style={styles.actionLabel}>Analisar</Text>
        </Pressable>
      </View>
      {schedule.state !== 'none' && latest ? <View style={styles.progress}>
        <HealthBar progress={schedule.progress} />
        <View style={styles.dates}>
          <Text style={styles.date}>{shortDate(new Date(latest.generatedAt))}</Text>
          <Text style={styles.date}>{schedule.state === 'due' ? describeNextScan(schedule) : `Próxima em ${shortDate(schedule.nextAt)}`}</Text>
        </View>
      </View> : null}
      {latest ? <Pressable accessibilityRole="button" onPress={() => openHealthSheet({ gardenId, plantId, view: 'history' })} style={({ pressed }) => [styles.link, styles.divided, pressed && styles.pressed]}>
        <Ionicons name="trending-up-outline" size={20} color={colors.ink} />
        <Text style={styles.linkText}>Ver histórico de análises</Text>
        <Ionicons name="chevron-forward" size={18} color={colors.ink} />
      </Pressable> : null}
    </View>
    {latest ? <Pressable accessibilityRole="button" accessibilityHint="Abre a última análise" onPress={() => openHealthSheet({ gardenId, plantId, view: 'latest' })}
      style={({ pressed }) => [styles.result, pressed && styles.pressed]}>
      <View style={styles.copy}>
        <AiBadge />
        <Text style={styles.resultTitle}>{conditionTitles[latest.condition]}</Text>
        <Text style={styles.text}>Não é um diagnóstico.</Text>
      </View>
      <Ionicons name="chevron-forward" size={18} color={colors.ink} />
    </Pressable> : null}
  </>;
}

const styles = StyleSheet.create({
  card: { borderRadius: 16, paddingHorizontal: 14, paddingVertical: 12, gap: 12, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  top: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  tile: { width: 40, height: 40, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.leafTint },
  copy: { flex: 1, gap: 3 },
  progress: { gap: 6 },
  title: { color: colors.ink, fontSize: 17, fontWeight: '800' },
  text: { color: colors.textSoft, fontSize: 13, lineHeight: 18 },
  dates: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', columnGap: 8 },
  date: { color: colors.text, fontSize: 12 },
  action: { minHeight: 48, flexDirection: 'row', gap: 6, paddingHorizontal: 10, borderRadius: 8, borderWidth: 1, borderColor: colors.borderStrong, alignItems: 'center', justifyContent: 'center' },
  actionLabel: { color: colors.accentStrong, fontSize: 14, fontWeight: '700' },
  divided: { borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 12 },
  link: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 10 },
  linkText: { flex: 1, color: colors.ink, fontSize: 15, fontWeight: '600' },
  result: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 16, padding: 16, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
  resultTitle: { color: colors.ink, fontSize: 17, fontWeight: '700' },
  pressed: { opacity: 0.7 },
});
