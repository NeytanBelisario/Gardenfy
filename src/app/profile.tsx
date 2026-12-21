import React, { useEffect, useRef, useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { AppHeader } from '../components/shell/AppHeader';
import { AppNavbar } from '../components/shell/AppNavbar';
import { AccountAvatar } from '../features/account/AccountAvatar';
import { useAccount } from '../features/account/AccountProvider';
import { accountPresentation } from '../features/account/accountPresentation';
import { ProfileProgressCard } from '../features/gardens/ProfileProgressCard';
import { gardenCareCount } from '../features/gardens/careActivity';
import { describeStreak, getStreak } from '../features/gardens/streak';
import { useGardensState } from '../features/gardens/store';
import { pointBalance } from '../features/gardens/rewards';
import { useNavbarVisibilityOnScroll } from '../hooks/useNavbarVisibilityOnScroll';
import { RemindersCard } from '../features/reminders/RemindersCard';
import { showSuccessToast } from '../components/shell/successToastStore';
import { colors } from '../theme/tokens';

export default function ProfileScreen() {
  const router = useRouter();
  const { section } = useLocalSearchParams<{ section?: string }>();
  const scroll = useRef<ScrollView>(null);
  const [remindersY, setRemindersY] = useState<number | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  useEffect(() => {
    if (section === 'reminders' && remindersY !== null) scroll.current?.scrollTo({ y: remindersY, animated: true });
  }, [section, remindersY]);
  const { session, loading } = useAccount();
  const { gardens, rewards } = useGardensState();
  const { name } = accountPresentation(session?.user);
  const points = Math.max(0, pointBalance(rewards));
  const plantsCount = gardens.reduce((total, garden) => total + garden.plantCount, 0);
  const careCount = gardens.reduce((total, garden) => total + gardenCareCount(garden), 0);
  const { current, best } = getStreak(gardens);
  const history = gardens.flatMap(garden => garden.plants.flatMap(plant => plant.history
    .filter(entry => entry.kind === 'care')
    .map(entry => ({ ...entry, plantName: plant.name, gardenId: garden.id, plantId: plant.id }))))
    .sort((a, b) => b.occurredAt.localeCompare(a.occurredAt)).slice(0, 20);
  const { navbarHidden, handleNavbarScroll } = useNavbarVisibilityOnScroll();

  return (
    <View style={styles.screen}>
      <AppHeader mode="menu" />
      <ScrollView ref={scroll} showsVerticalScrollIndicator={false} scrollEventThrottle={16}
        onScroll={event => handleNavbarScroll(event.nativeEvent.contentOffset.y)} contentContainerStyle={styles.content}>
        <Text accessibilityRole="header" style={styles.title}>Meu espaço</Text>
        <View style={styles.identity}>
          <View style={rewards.redeemed.includes('foliage') ? styles.foliage : undefined}><AccountAvatar size={68} /></View>
          <View style={styles.identityCopy}>
            <Text style={styles.name}>{name}</Text>
            <Text style={styles.text}>{loading ? 'Carregando sua conta…' : session ? 'Sua conta está conectada' : 'Você está usando sem conta'}</Text>
            <Pressable accessibilityRole="button" onPress={() => router.push('/account')} style={styles.accountLink}>
              <Text style={styles.link}>{session ? 'Gerenciar conta' : 'Entrar ou criar conta'}</Text>
            </Pressable>
          </View>
        </View>

        <View style={styles.progress}>
          <Text accessibilityRole="header" style={styles.progressTitle}>Seu progresso</Text>
          <Text style={styles.progressText}>Sequência atual · {describeStreak(current)}</Text>
          <Text style={styles.progressNote}>Melhor sequência · {describeStreak(best)}</Text>
          <View style={styles.wallet}>
            <Ionicons name="wallet-outline" size={24} color={colors.onInk} />
            <Text style={styles.points}>{points} {points === 1 ? 'ponto' : 'pontos'}</Text>
            <Pressable accessibilityRole="button" accessibilityLabel="Recompensas" onPress={() => router.push('/rewards')} style={styles.rewardLink}>
              <Text style={styles.rewardText}>Recompensas</Text>
              <Ionicons name="arrow-forward" size={18} color={colors.onInk} />
            </Pressable>
          </View>
        </View>

        <View style={styles.stats}>
          {[{ value: gardens.length, label: 'Jardins' }, { value: plantsCount, label: 'Plantas' }, { value: careCount, label: 'Cuidados' }].map(stat => (
            <View key={stat.label} style={styles.stat}><Text style={styles.value}>{stat.value}</Text><Text style={styles.statLabel}>{stat.label}</Text></View>
          ))}
        </View>

        <View style={styles.section}>
          <Text accessibilityRole="header" style={styles.sectionTitle}>Sua atividade</Text>
          <ProfileProgressCard gardens={gardens} inline />
          <Pressable accessibilityRole="button" accessibilityLabel="Histórico de cuidados" accessibilityState={{ expanded: historyOpen }} onPress={() => setHistoryOpen(!historyOpen)} style={styles.row}>
            <Ionicons name="calendar-outline" size={24} color={colors.ink} />
            <Text style={styles.rowText}>Histórico de cuidados</Text>
            <Ionicons name={historyOpen ? 'chevron-up' : 'chevron-forward'} size={20} color={colors.text} />
          </Pressable>
          {historyOpen ? <View style={styles.history}>
            <Text style={styles.text}>{history.length ? 'Últimos cuidados registrados' : 'Seus cuidados aparecem aqui depois da primeira rega ou adubação.'}</Text>
            {history.map(entry => <Pressable key={`${entry.plantId}-${entry.id}`} accessibilityRole="button" onPress={() => router.push({ pathname: '/gardens/[id]/plants/[plantId]', params: { id: entry.gardenId, plantId: entry.plantId } })} style={styles.historyItem}>
              <Text style={styles.historyName}>{entry.plantName} · {entry.careType === 'water' ? 'Rega' : 'Adubação'}</Text>
              <Text style={styles.text}>{new Date(entry.occurredAt).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}</Text>
            </Pressable>)}
          </View> : null}
        </View>

        <View style={styles.section} onLayout={event => setRemindersY(event.nativeEvent.layout.y)}>
          <Text accessibilityRole="header" style={styles.sectionTitle}>Preferências</Text>
          <RemindersCard inline />
          <Pressable accessibilityRole="button" onPress={() => router.push('/privacy')} style={styles.row}>
            <Ionicons name="shield-checkmark-outline" size={24} color={colors.ink} />
            <Text style={styles.rowText}>Dados e privacidade</Text>
            <Ionicons name="chevron-forward" size={20} color={colors.text} />
          </Pressable>
          <Pressable accessibilityRole="link" onPress={() => { void Linking.openURL('https://github.com/NeytanBelisario/Gardenfy/issues').catch(() => showSuccessToast('Não foi possível abrir a ajuda', 'Tente novamente.', { tone: 'error' })); }} style={styles.row}>
            <Ionicons name="help-circle-outline" size={24} color={colors.ink} />
            <Text style={styles.rowText}>Ajuda e suporte</Text>
            <Ionicons name="open-outline" size={18} color={colors.text} />
          </Pressable>
        </View>
        <View style={styles.storageNote}><Ionicons name="phone-portrait-outline" size={20} color={colors.text} /><Text style={styles.storageText}>Seus jardins, fotos e pontos estão salvos neste aparelho.</Text></View>
      </ScrollView>
      <AppNavbar hidden={navbarHidden} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { width: '100%', maxWidth: 640, alignSelf: 'center', paddingHorizontal: 22, paddingTop: 24, paddingBottom: 140, gap: 28 },
  title: { color: colors.ink, fontSize: 32, fontWeight: '800', letterSpacing: -0.8 },
  identity: { flexDirection: 'row', alignItems: 'center', gap: 16, borderBottomWidth: 1, borderBottomColor: colors.borderStrong, paddingBottom: 24 },
  identityCopy: { flex: 1, gap: 5 },
  name: { color: colors.ink, fontSize: 20, fontWeight: '800' },
  text: { color: colors.text, fontSize: 14, lineHeight: 21 },
  accountLink: { minHeight: 48, justifyContent: 'center', alignSelf: 'flex-start' },
  link: { color: colors.ink, fontSize: 15, fontWeight: '700', textDecorationLine: 'underline' },
  foliage: { borderWidth: 3, borderRadius: 40, borderColor: colors.accentStrong, padding: 3 },
  progress: { borderRadius: 24, backgroundColor: colors.ink, padding: 22, gap: 8 },
  progressTitle: { color: colors.onInk, fontSize: 25, fontWeight: '800' },
  progressText: { color: colors.onInk, fontSize: 18, fontWeight: '600' },
  progressNote: { color: '#d5e1cf', fontSize: 14, lineHeight: 21 },
  wallet: { marginTop: 12, paddingTop: 14, borderTopWidth: 1, borderTopColor: '#537157', flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 10, rowGap: 4 },
  points: { color: colors.onInk, fontSize: 17, fontWeight: '700' },
  rewardLink: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 8, marginLeft: 'auto' },
  rewardText: { color: colors.onInk, fontSize: 15, fontWeight: '600', textDecorationLine: 'underline' },
  stats: { flexDirection: 'row', paddingVertical: 4 },
  stat: { flex: 1, alignItems: 'center', gap: 5 },
  value: { color: colors.ink, fontSize: 30, fontWeight: '800' },
  statLabel: { color: colors.text, fontSize: 14 },
  section: { gap: 4 },
  sectionTitle: { color: colors.ink, fontSize: 23, fontWeight: '800', marginBottom: 10 },
  row: { minHeight: 68, flexDirection: 'row', alignItems: 'center', gap: 16, borderBottomWidth: 1, borderBottomColor: colors.border, paddingVertical: 16 },
  rowText: { flex: 1, color: colors.ink, fontSize: 17 },
  history: { paddingVertical: 12, gap: 14 },
  historyItem: { minHeight: 48, gap: 5 },
  historyName: { color: colors.ink, fontSize: 15, fontWeight: '600' },
  storageNote: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  storageText: { flex: 1, color: colors.text, fontSize: 13, lineHeight: 21 },
});
