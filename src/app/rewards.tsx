import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

import { AppHeader } from '../components/shell/AppHeader';
import { DAILY_BONUS_POINTS, DAILY_WATER_LIMIT, pointBalance, WATER_POINTS } from '../features/gardens/rewards';
import { useGardensState } from '../features/gardens/store';
import { colors } from '../theme/tokens';

export default function RewardsScreen() {
  const router = useRouter();
  const { rewards } = useGardensState();
  const balance = pointBalance(rewards);
  const available = Math.max(0, balance);
  const [rulesOpen, setRulesOpen] = useState(false);

  return (
    <View style={styles.screen}>
      <AppHeader title="Recompensas" mode="back" onPressLeading={() => router.canGoBack() ? router.back() : router.replace('/profile')} />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.balance}>
          <View style={styles.balanceRow}><Ionicons name="wallet-outline" size={28} color={colors.ink} /><Text accessibilityRole="header" style={styles.balanceValue}>{available} {available === 1 ? 'ponto' : 'pontos'}</Text></View>
          <Text style={styles.balanceLabel}>Ganhe pontos cuidando das suas plantas.</Text>
          <Pressable accessibilityRole="button" accessibilityState={{ expanded: rulesOpen }} onPress={() => setRulesOpen(!rulesOpen)} style={styles.rulesButton}><Text style={styles.rulesLabel}>Como ganhar pontos</Text><Ionicons name={rulesOpen ? 'chevron-up' : 'chevron-down'} size={16} color={colors.ink} /></Pressable>
          {rulesOpen ? <Text style={styles.text}>Ganhe {WATER_POINTS} pontos por rega prevista, até {DAILY_WATER_LIMIT} plantas por dia. Conclua as regas de Para hoje para liberar mais {DAILY_BONUS_POINTS} pontos. As conquistas em Meu espaço também valem pontos, uma vez cada.</Text> : null}
        </View>
        {balance < 0 ? <Text style={styles.text}>Uma correção nas regas descontou pontos. Os próximos pontos ganhos cobrem o ajuste de {Math.abs(balance)} antes de aparecerem no saldo.</Text> : null}
        <View style={styles.soon}>
          <Ionicons name="gift-outline" size={32} color={colors.accent} />
          <Text accessibilityRole="header" style={styles.title}>Em breve</Text>
          <Text style={[styles.text, styles.centered]}>Seus pontos continuam guardados.</Text>
        </View>
        <Text style={styles.text}>Os pontos ficam salvos neste aparelho.</Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { width: '100%', maxWidth: 640, alignSelf: 'center', padding: 20, paddingBottom: 48, gap: 16 },
  balance: { backgroundColor: colors.surfaceMuted, borderRadius: 20, padding: 20, gap: 8 },
  balanceRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  balanceLabel: { color: colors.text, fontSize: 15, lineHeight: 22 },
  balanceValue: { color: colors.ink, fontSize: 28, fontWeight: '700' },
  rulesButton: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 8 },
  rulesLabel: { color: colors.ink, fontSize: 14, fontWeight: '600' },
  soon: { alignItems: 'center', gap: 8, paddingHorizontal: 20, paddingVertical: 36, borderRadius: 22, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
  centered: { textAlign: 'center' },
  title: { color: colors.ink, fontSize: 18, fontWeight: '600' },
  text: { color: colors.text, fontSize: 14, lineHeight: 21 },
});
