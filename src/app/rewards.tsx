import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

import { AppHeader } from '../components/shell/AppHeader';
import { showSuccessToast } from '../components/shell/successToastStore';
import { DAILY_BONUS_POINTS, DAILY_WATER_LIMIT, pointBalance, rewardCatalog, WATER_POINTS, type RewardId } from '../features/gardens/rewards';
import { redeemReward, useGardensState } from '../features/gardens/store';
import { colors } from '../theme/tokens';
import { RewardPreview } from '../features/gardens/RewardPreview';

export default function RewardsScreen() {
  const router = useRouter();
  const { rewards } = useGardensState();
  const balance = pointBalance(rewards);
  const available = Math.max(0, balance);
  const [busy, setBusy] = useState<RewardId | null>(null);
  const [rulesOpen, setRulesOpen] = useState(false);

  async function redeem(reward: typeof rewardCatalog[number]) {
    setBusy(reward.id);
    try {
      await redeemReward(reward.id);
      showSuccessToast('Recompensa resgatada', reward.name);
    } catch (cause) {
      showSuccessToast('Não foi possível resgatar', cause instanceof Error ? cause.message : 'Tente novamente.', { tone: 'error' });
    } finally {
      setBusy(null);
    }
  }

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
        {balance < 0 ? <Text style={styles.text}>Uma correção nas regas descontou pontos. Os próximos pontos ganhos cobrem o ajuste de {Math.abs(balance)} antes de ficarem disponíveis para trocas.</Text> : null}
        {rewardCatalog.map((reward) => {
          const owned = rewards.redeemed.includes(reward.id);
          const missing = reward.cost - balance;
          return (
            <View key={reward.id} style={styles.card}>
              <View style={styles.row}>
                <RewardPreview id={reward.id} />
                <View style={styles.copy}>
                  <Text accessibilityRole="header" style={styles.title}>{reward.name}</Text>
                  <Text style={styles.price}>{reward.cost} pontos</Text>
                  <Text style={styles.text}>{reward.description}</Text>
                </View>
              </View>
              {owned ? <Text style={styles.price}>Resgatado e aplicado</Text> : missing > 0 ? (
                <Text style={styles.text}>{missing === 1 ? 'Falta 1 ponto' : `Faltam ${missing} pontos`}</Text>
              ) : (
                <Pressable accessibilityRole="button" accessibilityLabel={`Resgatar ${reward.name} por ${reward.cost} pontos`}
                  accessibilityState={{ disabled: busy !== null, busy: busy === reward.id }} disabled={busy !== null}
                  onPress={() => redeem(reward)} style={({ pressed }) => [styles.button, pressed && styles.pressed]}>
                  <Text style={styles.buttonText}>{busy === reward.id ? 'Resgatando…' : `Resgatar por ${reward.cost} pontos`}</Text>
                </Pressable>
              )}
            </View>
          );
        })}
        <Text style={styles.text}>Pontos e recompensas ficam salvos neste aparelho.</Text>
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
  card: { backgroundColor: colors.surface, borderRadius: 22, padding: 18, gap: 14, borderWidth: 1, borderColor: colors.border },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  copy: { flex: 1, gap: 4 },
  title: { color: colors.ink, fontSize: 18, fontWeight: '600' },
  text: { color: colors.text, fontSize: 14, lineHeight: 21 },
  price: { color: colors.accentStrong, fontSize: 15, fontWeight: '600' },
  button: { minHeight: 48, backgroundColor: colors.ink, borderRadius: 14, padding: 12, justifyContent: 'center', alignItems: 'center' },
  buttonText: { color: colors.onInk, fontSize: 15, fontWeight: '800' },
  pressed: { opacity: 0.75 },
});
