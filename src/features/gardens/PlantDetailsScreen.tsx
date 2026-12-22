import React, { useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useCompactLayout } from '../../hooks/useCompactLayout';
import { PlantPhoto } from '../../components/PlantPhoto';
import { careLabels } from './plantHistory';
import { PlantCareDialog, type PlantCareAction } from './PlantCareDialog';
import { GardenManagementDialog, type GardenManagementAction } from './GardenManagementDialog';
import { PlantInfoDialog } from './PlantInfoDialog';
import { WateringIntervalDialog } from './WateringIntervalDialog';
import { LightSpotDialog } from './LightSpotDialog';
import { PlantWateringCard } from './PlantWateringCard';
import { describeLightStatus, getLightStatus, spotPhrase } from './light';
import { getRoutineStatus } from './routine';
import { PlantHistoryCard } from './PlantHistoryCard';
import { getWaterStatus } from './watering';
import { careSummary } from './waterPresentation';
import { useCareEstimateStatus } from './CareEstimateSync';
import { lastPlantCare } from './careActivity';
import { getWaterPointsEarned, recordPlantCare, useGardenDetails, useGardensState } from './store';
import type { PlantCareType } from './types';

import { colors } from '../../theme/tokens';
import { GardenSectionTabs } from './GardenSectionTabs';
import { PlantEvolution } from './PlantEvolution';

type IoniconName = React.ComponentProps<typeof Ionicons>['name'];


const sections = [{ id: 'care', label: 'Cuidados' }, { id: 'evolution', label: 'Evolução' }] as const;
type Section = typeof sections[number]['id'];

function RoundButton({ icon, label, disabled, onPress }: { icon: IoniconName; label: string; disabled?: boolean; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} disabled={disabled} onPress={onPress} hitSlop={4} style={({ pressed }) => [styles.roundButton, pressed && styles.pressed]}>
      <Ionicons name={icon} size={24} color={colors.ink} />
    </Pressable>
  );
}

export default function PlantDetailsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const compact = useCompactLayout();
  const params = useLocalSearchParams<{ id?: string | string[]; plantId?: string | string[]; section?: string; gardenSection?: string }>();
  const id = Array.isArray(params.id) ? params.id[0] : params.id;
  const plantId = Array.isArray(params.plantId) ? params.plantId[0] : params.plantId;
  const garden = useGardenDetails(id);
  const plant = garden?.plants.find((item) => item.id === plantId);
  const [section, setSection] = useState<Section>(() => params.section === 'evolution' ? 'evolution' : 'care');
  const { rewards } = useGardensState();
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [action, setAction] = useState<PlantCareAction | null>(null);
  const [management, setManagement] = useState<GardenManagementAction | null>(null);
  const [infoOpen, setInfoOpen] = useState(false);
  const [intervalOpen, setIntervalOpen] = useState(false);
  const [lightOpen, setLightOpen] = useState(false);
  const light = plant ? getLightStatus(plant) : undefined;
  const routine = plant ? getRoutineStatus(plant) : undefined;
  const water = plant ? getWaterStatus(plant) : undefined;
  const lastFertilize = plant ? lastPlantCare(plant, 'fertilize') : undefined;
  const estimateStatus = useCareEstimateStatus(plant);
  const summary = water ? careSummary[water.state] : undefined;
  const locked = busy || !!action || !!management;
  const back = () => {
    if (busyRef.current) return;
    if (garden) router.replace({ pathname: '/gardens/[id]', params: { id: garden.id, section: params.gardenSection ?? 'plants' } });
    else router.replace('/');
  };
  const record = async (careType: PlantCareType) => {
    if (!garden || !plant || busyRef.current || action || management) return;
    busyRef.current = true; setBusy(true); setError(null); setNotice(null);
    try {
      const care = await recordPlantCare(garden.id, plant.id, careType);
      const pointsEarned = getWaterPointsEarned(care.id);
      setNotice(pointsEarned ? `Rega registrada. Você ganhou ${pointsEarned} pontos.` : careLabels[careType] + ' registrada. Seu histórico foi atualizado.');
    }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Não foi possível registrar. Tente novamente.'); }
    finally { busyRef.current = false; setBusy(false); }
  };
  return (
    <View style={styles.screen}>
      <View style={[styles.topBar, { paddingTop: insets.top + 12 }]}>
        <RoundButton icon="arrow-back" label="Voltar ao jardim" onPress={back} />
        <Text numberOfLines={1} style={styles.topTitle}>{garden?.name ?? 'Minhas plantas'}</Text>
        {plant ? <RoundButton icon="information-circle-outline" label={'Ver informações de ' + plant.name} disabled={busy} onPress={() => setInfoOpen(true)} /> : <View style={styles.roundSpacer} />}
      </View>
      <ScrollView contentContainerStyle={[styles.content, compact && styles.contentCompact, { paddingBottom: 32 + insets.bottom }]}>
        {garden && plant && water ? <>
          <View style={styles.hero}>
            <PlantPhoto uri={plant.imageUrl} compact style={[styles.photo, compact && styles.photoCompact, rewards.redeemed.includes('terracotta') && styles.terracotta]} label={'Foto de ' + plant.name} />
            <View style={styles.heroCopy}>
              <View style={styles.nameRow}>
                <Text accessibilityRole="header" style={[styles.title, compact && styles.titleCompact]}>{plant.name}</Text>
                <Pressable accessibilityRole="button" accessibilityLabel={'Editar ' + plant.name} disabled={busy} onPress={() => setManagement({ mode: 'edit', plant })} style={({ pressed }) => [styles.editButton, pressed && styles.pressed]}>
                  <View style={styles.editIcon}><Ionicons name="pencil" size={14} color={colors.accentStrong} /></View>
                </Pressable>
              </View>
              {plant.species ? <Text style={styles.species}>{plant.species.scientificName}</Text> : plant.subtitle ? <Text style={styles.caption}>{plant.subtitle}</Text> : null}
              {summary ? <View style={styles.summary}>
                <Ionicons name={summary.icon} size={18} color={water.state === 'never' ? colors.water : summary.color} /><Text style={styles.summaryText}>{summary.label}</Text>
              </View> : null}
            </View>
          </View>

          <GardenSectionTabs sections={sections} active={section} onChange={setSection} underline />
          {section === 'evolution' ? <PlantEvolution key={plant.id} garden={garden} plant={plant} /> : <>
          <Text accessibilityRole="header" style={styles.heading}>Cuidados da planta</Text>
          <PlantWateringCard status={water} busy={locked} loading={estimateStatus === 'loading'} onAdjust={() => setIntervalOpen(true)} onWater={() => record('water')} />

          <View style={styles.sideCard}>
            <Pressable accessibilityRole="button" accessibilityLabel={light?.spot ? 'Luz: ' + spotPhrase(light.spot).toLowerCase() + '. Mudar local' : 'Luz: definir onde a planta fica'}
              disabled={locked} onPress={() => setLightOpen(true)} style={({ pressed }) => [styles.careRow, pressed && styles.pressed]}>
              <View style={styles.iconTile}><Ionicons name="sunny-outline" size={24} color={colors.sun} /></View>
              <View style={styles.careCopy}>
                <Text style={styles.sideTitle}>Luz</Text>
                <Text style={styles.careCaption}>
                  {light?.spot ? (light.fit ? describeLightStatus(light) + ' · ' : '') + spotPhrase(light.spot) : 'Definir onde ela fica'}
                </Text>
                {light?.fit && light.referenceSource === 'ai' ? <Text style={styles.aiBadge}>Estimativa da IA</Text> : null}
              </View>
              <Ionicons name="pencil-outline" size={20} color={colors.ink} />
            </Pressable>
            <View style={styles.divider} />
            <View style={styles.careRow}>
              <View style={[styles.iconTile, styles.fertilizeTile]}><MaterialCommunityIcons name="sprout-outline" size={24} color={colors.accentStrong} /></View>
              <View style={styles.careCopy}>
                <Text style={styles.sideTitle}>Adubação</Text>
                <Text style={styles.careCaption}>
                  {lastFertilize ? 'Última em ' + new Date(lastFertilize.occurredAt).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }) : 'Nenhuma adubação registrada'}
                </Text>
              </View>
              <Pressable accessibilityRole="button" accessibilityLabel="Registrar adubação" accessibilityState={{ disabled: locked, busy }}
                disabled={locked} onPress={() => record('fertilize')} style={({ pressed }) => [styles.fertilize, pressed && styles.pressed]}>
                <Text style={styles.fertilizeLabel}>Adubar</Text>
              </Pressable>
            </View>
          </View>

          {error ? <Text accessibilityRole="alert" style={styles.errorText}>{error}</Text> : null}
          {notice ? <Text accessibilityLiveRegion="polite" style={styles.success}>{notice}</Text> : null}

          <PlantHistoryCard plant={plant} routine={routine} disabled={busy} onManage={(next) => { if (!busyRef.current) { setNotice(null); setAction(next); } }} />
          </>}
        </> : <View style={styles.historyCard}><Text style={styles.heading}>Planta não encontrada</Text><Text style={styles.text}>Volte ao jardim para continuar com suas plantas.</Text><Pressable accessibilityRole="button" onPress={back} style={styles.secondary}><Text style={styles.label}>Voltar ao jardim</Text></Pressable></View>}
      </ScrollView>
      {garden && plant && action ? <PlantCareDialog key={action.mode + '-' + action.record.id} gardenId={garden.id} plantId={plant.id} action={action} onClose={() => setAction(null)} /> : null}
      {garden && plant && lightOpen ? <LightSpotDialog gardenId={garden.id} plant={plant} onClose={() => setLightOpen(false)} /> : null}
      {garden && plant && intervalOpen ? <WateringIntervalDialog gardenId={garden.id} plant={plant} onClose={() => setIntervalOpen(false)} /> : null}
      {garden && plant && infoOpen ? <PlantInfoDialog plant={plant} onClose={() => setInfoOpen(false)} onReviewSpecies={() => router.push({ pathname: '/gardens/[id]/plants/[plantId]/scan', params: { id: garden.id, plantId: plant.id } })} /> : null}
      {garden && plant && management ? <GardenManagementDialog key={management.mode} garden={garden} action={management} onClose={() => setManagement(null)} onGardenDeleted={() => router.replace('/')} onPlantDeleted={back} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  terracotta: { borderWidth: 4, borderColor: colors.terracotta },
  screen: { flex: 1, backgroundColor: colors.background, overflow: 'hidden' },
  topBar: { width: '100%', maxWidth: 720, alignSelf: 'center', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, paddingHorizontal: 16 },
  topTitle: { flex: 1, textAlign: 'center', color: colors.ink, fontSize: 17, fontWeight: '700' },
  roundButton: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  roundSpacer: { width: 48, height: 48 },
  content: { width: '100%', maxWidth: 720, alignSelf: 'center', padding: 20, gap: 16 },
  contentCompact: { padding: 16, gap: 14 },
  hero: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 4 },
  photo: { width: 112, height: 112, borderRadius: 16 },
  photoCompact: { width: 88, height: 88 },
  heroCopy: { flex: 1, gap: 5, alignItems: 'flex-start' },
  nameRow: { flexDirection: 'row', alignItems: 'flex-start', alignSelf: 'stretch' },
  editButton: { width: 44, height: 44, alignItems: 'center', paddingTop: 1 },
  editIcon: { width: 28, height: 28, borderRadius: 14, backgroundColor: colors.surfaceMuted, alignItems: 'center', justifyContent: 'center' },
  title: { flex: 1, color: colors.ink, fontSize: 26, lineHeight: 29, fontWeight: '800', letterSpacing: -0.5 },
  titleCompact: { fontSize: 22, lineHeight: 25 },
  species: { color: colors.accentStrong, fontSize: 14, fontStyle: 'italic' },
  summary: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 3 },
  summaryText: { color: colors.text, fontSize: 13, fontWeight: '600', flexShrink: 1 },
  heading: { color: colors.ink, fontSize: 22, fontWeight: '800', letterSpacing: -0.3 },
  sideCard: { borderRadius: 16, paddingHorizontal: 14, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  careRow: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 66, paddingVertical: 12 },
  iconTile: { width: 40, height: 40, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.sunTint },
  fertilizeTile: { backgroundColor: colors.leafTint },
  careCopy: { flex: 1, gap: 3, alignItems: 'flex-start' },
  sideTitle: { color: colors.ink, fontSize: 17, fontWeight: '800' },
  careCaption: { color: colors.textSoft, fontSize: 13, lineHeight: 18 },
  divider: { height: 1, backgroundColor: colors.border },
  fertilize: { minHeight: 44, paddingHorizontal: 9, paddingVertical: 4, borderRadius: 8, borderWidth: 1, borderColor: colors.borderStrong, alignItems: 'center', justifyContent: 'center' },
  fertilizeLabel: { color: colors.accentStrong, fontSize: 14, fontWeight: '700' },
  aiBadge: { overflow: 'hidden', color: colors.ai, backgroundColor: colors.aiTint, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3, fontSize: 12, fontWeight: '700', marginTop: 4 },
  text: { color: colors.text, fontSize: 15, lineHeight: 22 },
  label: { color: colors.ink, fontSize: 15, fontWeight: '700', flexShrink: 1 },
  caption: { color: colors.text, fontSize: 13, lineHeight: 21 },
  secondary: { minHeight: 52, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 16, padding: 16, borderWidth: 1, borderColor: colors.borderStrong },
  historyCard: { borderRadius: 20, padding: 20, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, gap: 10 },
  errorText: { color: colors.danger, fontSize: 14, lineHeight: 22 },
  success: { color: colors.ink, fontSize: 14, lineHeight: 22, fontWeight: '700' },
  pressed: { opacity: 0.7 },
});
