import React, { useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import { AppHeader } from '../components/shell/AppHeader';
import { AppNavbar } from '../components/shell/AppNavbar';
import { openGardenSheet } from '../components/shell/shellUiStore';
import { GardenCover } from '../features/gardens/GardenCover';
import type { GardenDetails } from '../features/gardens/types';
import { useGardensState } from '../features/gardens/store';
import { TodaySection } from '../features/gardens/TodaySection';
import { FirstStepsCard } from '../features/onboarding/FirstStepsCard';
import { StreakDialog } from '../features/gardens/StreakDialog';
import { describeStreak, getStreak } from '../features/gardens/streak';
import { useAccount } from '../features/account/AccountProvider';
import { accountPresentation } from '../features/account/accountPresentation';
import { useNavbarVisibilityOnScroll } from '../hooks/useNavbarVisibilityOnScroll';
import { HomeHealthCard } from '../features/plant-health/HomeHealthCard';
import { getHealthSchedule, isHealthPending } from '../features/plant-health/healthSchedule';
import { useHealth } from '../features/plant-health/healthStore';
import { colors } from '../theme/tokens';

function GardenCard({ garden, twoColumns }: { garden: GardenDetails; twoColumns: boolean }) {
  const router = useRouter();
  const { visible, signedIn, latest } = useHealth();
  const toScan = garden.plants.filter((plant) => isHealthPending(getHealthSchedule(latest[plant.id]))).length;
  const detail = visible && signedIn && garden.plantCount ? toScan ? toScan + ' para escanear' : 'Análises em dia' : garden.label;
  return (
    <Pressable accessibilityRole="button"
      accessibilityLabel={'Abrir ' + garden.name + ', ' + garden.plantCount + (garden.plantCount === 1 ? ' planta' : ' plantas') + ', ' + detail}
      style={({ pressed }) => [styles.card, { width: twoColumns ? '48%' : '100%' }, pressed && styles.pressed]}
      onPress={() => router.push({ pathname: '/gardens/[id]', params: { id: garden.id } })}>
      <GardenCover garden={garden} label={'Capa de ' + garden.name} style={styles.cover} />
      <View style={styles.cardCopy}>
        <Text style={styles.gardenName} numberOfLines={2}>{garden.name}</Text>
        <Text style={styles.secondary}>{garden.plantCount} {garden.plantCount === 1 ? 'planta' : 'plantas'} · {detail}</Text>
      </View>
    </Pressable>
  );
}

export default function HomeScreen() {
  const router = useRouter();
  const { gardens } = useGardensState();
  const { session } = useAccount();
  const { name } = accountPresentation(session?.user);
  const { width, fontScale } = useWindowDimensions();
  const { navbarHidden, handleNavbarScroll } = useNavbarVisibilityOnScroll();
  const [streakOpen, setStreakOpen] = useState(false);
  const streak = getStreak(gardens);
  const twoColumns = width >= 360 && fontScale <= 1.2;
  const greeting = new Date().getHours() < 12 ? 'Bom dia' : new Date().getHours() < 18 ? 'Boa tarde' : 'Boa noite';
  return (
    <View style={styles.screen}>
      <AppHeader mode="menu" />
      <ScrollView showsVerticalScrollIndicator={false} scrollEventThrottle={16}
        onScroll={event => handleNavbarScroll(event.nativeEvent.contentOffset.y)} contentContainerStyle={styles.content}>
        {gardens.length ? <>
          <View style={styles.greeting}>
            <Text accessibilityRole="header" style={styles.greetingTitle}>{greeting}{session && name !== 'Meu perfil' ? ', ' + name.split(' ')[0] : ''}</Text>
            {streak.trackedPlants ? <Pressable accessibilityRole="button" accessibilityLabel={'Sequência: ' + describeStreak(streak.current) + '. Ver detalhes'} onPress={() => setStreakOpen(true)} style={styles.streak}>
              <Ionicons name="leaf-outline" size={18} color={colors.accent} />
              <Text style={styles.streakText}>{streak.current ? describeStreak(streak.current) + ' de cuidado' : 'Sua rotina de cuidados começa hoje'}</Text>
              <Ionicons name="chevron-forward" size={16} color={colors.accent} />
            </Pressable> : null}
          </View>
          <HomeHealthCard gardens={gardens} />
          <TodaySection gardens={gardens} />
          <FirstStepsCard gardens={gardens} />
          <View style={styles.sectionHeader}>
            <Text accessibilityRole="header" style={styles.sectionTitle}>Meus jardins</Text>
            <Pressable accessibilityRole="button" accessibilityLabel="Criar jardim" onPress={() => openGardenSheet()} style={styles.newButton}>
              <Ionicons name="add" size={24} color={colors.ink} />
            </Pressable>
          </View>
          <View style={styles.grid}>{gardens.map(garden => <GardenCard key={garden.id} garden={garden} twoColumns={twoColumns} />)}</View>
        </> : <View style={styles.welcome}>
          <Image source={require('../../assets/images/gardenfy-welcome.jpg')} style={[styles.welcomePhoto, { height: Math.min((Math.min(width, 720) - 40) / 1.5, 280) }]} resizeMode="cover" accessibilityLabel="Costela-de-adão em um vaso claro" />
          <View style={styles.welcomeCopy}>
            <Text accessibilityRole="header" style={styles.welcomeTitle}>Seu primeiro jardim começa aqui</Text>
            <Text style={styles.welcomeText}>Organize suas plantas e acompanhe os cuidados.</Text>
            <Pressable accessibilityRole="button" accessibilityLabel="Criar meu primeiro jardim" onPress={() => openGardenSheet()} style={({ pressed }) => [styles.primaryButton, pressed && styles.pressed]}>
              <Ionicons name="add" size={22} color={colors.onInk} /><Text style={styles.primaryButtonText}>Criar primeiro jardim</Text>
            </Pressable>
            <Pressable accessibilityRole="button" onPress={() => router.push('/scan')} style={styles.secondaryButton}><Text style={styles.secondaryButtonText}>Escanear planta</Text><Ionicons name="arrow-forward" size={18} color={colors.ink} /></Pressable>
          </View>
        </View>}
      </ScrollView>
      <AppNavbar hidden={navbarHidden} />
      {streakOpen ? <StreakDialog streak={streak} onClose={() => setStreakOpen(false)} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { width: '100%', maxWidth: 720, alignSelf: 'center', paddingHorizontal: 20, paddingTop: 16, paddingBottom: 130, gap: 20 },
  welcome: { borderRadius: 24, overflow: 'hidden', backgroundColor: colors.surfaceWarm },
  welcomePhoto: { width: '100%' },
  welcomeCopy: { padding: 22, alignItems: 'center', gap: 16 },
  welcomeTitle: { color: colors.ink, fontSize: 27, lineHeight: 33, fontWeight: '700', letterSpacing: -0.7, textAlign: 'center' },
  welcomeText: { color: colors.text, fontSize: 16, lineHeight: 24, textAlign: 'center', maxWidth: 320 },
  primaryButton: { minHeight: 52, width: '100%', borderRadius: 16, backgroundColor: colors.ink, paddingHorizontal: 16, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  primaryButtonText: { flexShrink: 1, color: colors.onInk, fontSize: 16, fontWeight: '600', textAlign: 'center' },
  secondaryButton: { minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  secondaryButtonText: { color: colors.ink, fontSize: 15, fontWeight: '600' },
  greeting: { gap: 8 },
  greetingTitle: { color: colors.ink, fontSize: 27, fontWeight: '700', letterSpacing: -0.6 },
  streak: { alignSelf: 'flex-start', minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 8 },
  streakText: { flexShrink: 1, color: colors.text, fontSize: 14 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  sectionTitle: { fontSize: 22, fontWeight: '700', color: colors.ink },
  newButton: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center', borderRadius: 24, backgroundColor: colors.surfaceMuted },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  card: { borderRadius: 20, overflow: 'hidden', backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  cover: { width: '100%', aspectRatio: 1.4, borderRadius: 0 },
  cardCopy: { padding: 14, gap: 4 },
  gardenName: { color: colors.ink, fontSize: 18, fontWeight: '600' },
  secondary: { color: colors.text, fontSize: 13, lineHeight: 19 },
  pressed: { opacity: 0.75 },
});
