import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { openHealthSheet } from '../../components/shell/shellUiStore';
import { Button } from '../../components/ui/Button';
import { colors } from '../../theme/tokens';
import { conditionTitles, describeLastScan, describeNextScan, getHealthSchedule, getScanOffer } from './healthSchedule';
import { refreshHealth, useHealth } from './healthStore';
import { AiBadge, HealthBar, ScanButton } from './healthUi';

const shortDate = (date: Date) => date.toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' });

export function PlantHealthCard({ gardenId, plantId, plantName, disabled }: { gardenId: string; plantId: string; plantName: string; disabled?: boolean }) {
  const { status, visible, signedIn, access, latest: all } = useHealth();
  const latest = all[plantId];
  if (!visible || !access) {
    if (status === 'loading') return null;
    return <View style={styles.card}>
      <Text accessibilityRole="header" style={styles.title}>Acompanhamento por foto</Text>
      <Text style={styles.text}>{status === 'off' ? 'Em breve' : 'Não foi possível consultar suas análises.'}</Text>
      {status === 'error' ? <Button label="Tentar novamente" variant="secondary" onPress={() => { void refreshHealth(); }} /> : null}
    </View>;
  }
  const schedule = getHealthSchedule(latest);
  const scan = () => openHealthSheet({ gardenId, plantId, view: 'scan' });
  const action = schedule.state === 'none' ? 'Realizar primeira análise' : schedule.state === 'due' ? 'Escanear hoje' : 'Escanear';
  return <>
    <View style={styles.card}>
      <Text accessibilityRole="header" style={styles.title}>Acompanhamento por foto</Text>
      <View style={styles.top}>
        <View style={styles.copy}>
          <Text style={styles.text}>{describeLastScan(schedule)}</Text>
          {schedule.state !== 'none' && latest ? <>
            <HealthBar progress={schedule.progress} />
            <View style={styles.dates}>
              <Text style={styles.date}>{shortDate(new Date(latest.generatedAt))}</Text>
              <Text style={styles.date}>{schedule.state === 'due' ? describeNextScan(schedule) : `Próxima em ${shortDate(schedule.nextAt)}`}</Text>
            </View>
          </> : null}
        </View>
        <View style={styles.action}>
          <ScanButton size={52} label={`${action}: ${plantName}`} disabled={disabled} onPress={scan} />
          <Text accessible={false} style={styles.actionLabel}>{action}</Text>
        </View>
      </View>
      <Text style={[styles.text, styles.divided]}>{signedIn ? getScanOffer(access).label : `${access.freeRemaining} análises grátis por mês, com conta`}</Text>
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
  card: { borderRadius: 16, padding: 16, gap: 12, backgroundColor: colors.surfaceMuted },
  top: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  copy: { flex: 1, gap: 6 },
  title: { color: colors.ink, fontSize: 19, fontWeight: '700' },
  text: { color: colors.text, fontSize: 13, lineHeight: 18 },
  dates: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', columnGap: 8 },
  date: { color: colors.text, fontSize: 12 },
  action: { width: 88, alignItems: 'center', gap: 6 },
  actionLabel: { color: colors.ink, fontSize: 13, fontWeight: '700', textAlign: 'center' },
  divided: { borderTopWidth: 1, borderTopColor: colors.borderStrong, paddingTop: 12 },
  link: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 10 },
  linkText: { flex: 1, color: colors.ink, fontSize: 15, fontWeight: '600' },
  result: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 16, padding: 16, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
  resultTitle: { color: colors.ink, fontSize: 17, fontWeight: '700' },
  pressed: { opacity: 0.7 },
});
