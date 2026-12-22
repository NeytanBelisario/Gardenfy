import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { AppHeader } from '../../components/shell/AppHeader';
import { AppNavbar } from '../../components/shell/AppNavbar';
import { useNavbarVisibilityOnScroll } from '../../hooks/useNavbarVisibilityOnScroll';
import { GardenIdentityIcon } from '../../features/gardens/icons';
import { GardenManagementDialog, type GardenManagementAction } from '../../features/gardens/GardenManagementDialog';
import { GardenPlantCard } from '../../features/gardens/GardenPlantCard';
import { LightSpotDialog } from '../../features/gardens/LightSpotDialog';
import { normalizePlantName } from '../../features/gardens/careProfiles';
import { gardenCareCount } from '../../features/gardens/careActivity';
import { compareWaterUrgency, getWaterStatus } from '../../features/gardens/watering';
import { useGardenDetails } from '../../features/gardens/store';
import { colors } from '../../theme/tokens';
import { CareAgenda } from '../../features/gardens/CareAgendaScreen';
import { GardenOverview } from '../../features/gardens/GardenOverview';
import { GardenSectionTabs } from '../../features/gardens/GardenSectionTabs';

/** The search box only earns its space once the list gets long. */
const SEARCH_FROM = 6;
const sections = [{ id: 'plants', label: 'Plantas' }, { id: 'agenda', label: 'Agenda' }, { id: 'overview', label: 'Resumo' }] as const;
type Section = typeof sections[number]['id'];


export default function GardenDetailsScreen() {
  const router = useRouter();
  const { navbarHidden, handleNavbarScroll } = useNavbarVisibilityOnScroll();
  const params = useLocalSearchParams<{ id?: string | string[]; section?: string }>();
  const id = Array.isArray(params.id) ? params.id[0] : params.id;
  const garden = useGardenDetails(id);
  const [section, setSection] = useState<Section>(() => params.section === 'agenda' || params.section === 'overview' ? params.section : 'plants');
  const [action, setAction] = useState<GardenManagementAction | null>(null);
  const [lightPlantId, setLightPlantId] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const plants = useMemo(() => {
    const matching = garden?.plants.filter((plant) => normalizePlantName([plant.name, plant.subtitle, plant.species?.scientificName ?? ''].join(' ')).includes(normalizePlantName(query))) ?? [];
    return matching.map((plant) => ({ plant, water: getWaterStatus(plant) })).sort((a, b) => compareWaterUrgency(a.water, b.water)).map((item) => item.plant);
  }, [garden, query]);
  const thirsty = garden?.plants.filter((plant) => { const state = getWaterStatus(plant).state; return state === 'due' || state === 'overdue'; }).length ?? 0;
  const lightPlant = garden?.plants.find((plant) => plant.id === lightPlantId);
  const careCount = garden ? gardenCareCount(garden) : 0;
  const add = () => { if (garden) router.push({ pathname: '/gardens/[id]/plants/add', params: { id: garden.id } }); };
  const identify = () => { if (garden) router.push({ pathname: '/gardens/[id]/plants/scan', params: { id: garden.id } }); };
  return (
    <View style={styles.screen}>
      <AppHeader title={garden?.name ?? 'Jardim'} mode="back" onPressLeading={() => router.replace('/')} />
      <ScrollView keyboardShouldPersistTaps="handled" scrollEventThrottle={16} onScroll={event => handleNavbarScroll(event.nativeEvent.contentOffset.y)} contentContainerStyle={{ paddingBottom: 130 }}>
        <View style={styles.inner}>
          {garden ? <>
            <View style={styles.summary}>
              <GardenIdentityIcon icon={garden.icon} size={28} color={colors.accent} />
              <View style={styles.summaryCopy}>
                <Text style={styles.summaryTitle}>{garden.plantCount} {garden.plantCount === 1 ? 'planta' : 'plantas'} · {garden.label}</Text>
                <Text style={styles.caption}>{careCount} {careCount === 1 ? 'cuidado registrado' : 'cuidados registrados'}{thirsty ? ` · ${thirsty} com rega prevista` : ''}</Text>
              </View>
              <Pressable accessibilityRole="button" accessibilityLabel="Editar jardim" onPress={() => setAction({ mode: 'edit' })} style={styles.editButton}><Ionicons name="pencil-outline" size={21} color={colors.ink} /></Pressable>
            </View>
            <GardenSectionTabs sections={sections} active={section} onChange={setSection} />
            {section === 'agenda' ? <View style={styles.section}><CareAgenda key={garden.id} selectedGardens={[garden]} gardenId={garden.id} /></View>
              : section === 'overview' ? <View style={styles.section}><GardenOverview garden={garden} /></View>
              : <>
            <View style={styles.tiles}>
              <Pressable accessibilityRole="button" onPress={add} style={({ pressed }) => [styles.tile, styles.tilePrimary, pressed && styles.pressed]}>
                <Ionicons name="add" size={22} color={colors.onInk} /><Text style={styles.tilePrimaryText}>Adicionar planta</Text>
              </Pressable>
              <Pressable accessibilityRole="button" onPress={identify} style={({ pressed }) => [styles.tile, pressed && styles.pressed]}>
                <Ionicons name="scan-outline" size={22} color={colors.ink} /><Text style={styles.tileText}>Identificar por foto</Text>
              </Pressable>
            </View>

            <View style={styles.list}>
              <View style={styles.listHeader}>
                <Text accessibilityRole="header" style={styles.heading}>Plantas do jardim</Text>
                {garden.plantCount ? <Text accessibilityLabel={garden.plantCount === 1 ? '1 planta' : garden.plantCount + ' plantas'} style={styles.count}>{garden.plantCount}</Text> : null}
              </View>
              {garden.plantCount >= SEARCH_FROM || query ? <View style={styles.search}>
                <Ionicons name="search-outline" size={20} color={colors.text} />
                <TextInput accessibilityLabel="Buscar plantas neste jardim" placeholder="Buscar suas plantas" value={query} onChangeText={setQuery} style={styles.input} placeholderTextColor={colors.text} />
                {query ? <Pressable accessibilityRole="button" accessibilityLabel="Limpar busca" onPress={() => setQuery('')} style={styles.clear}><Ionicons name="close-circle" size={22} color={colors.text} /></Pressable> : null}
              </View> : null}
              {garden.plantCount > 1 && !query ? <Text style={styles.caption}>Quem precisa de água aparece primeiro</Text> : null}
              {plants.map((plant) => <GardenPlantCard key={plant.id} gardenId={garden.id} plant={plant}
                onOpen={() => router.push({ pathname: '/gardens/[id]/plants/[plantId]', params: { id: garden.id, plantId: plant.id } })}
                onLight={() => setLightPlantId(plant.id)} />)}
              {!plants.length ? <View style={styles.empty}>
                <Ionicons name={garden.plantCount ? 'search-outline' : 'leaf-outline'} size={44} color={colors.accent} />
                <Text style={styles.heading}>{garden.plantCount ? 'Nenhuma planta com esse nome' : 'Seu jardim está pronto'}</Text>
                <Text style={styles.text}>{garden.plantCount ? 'Tente buscar por outro nome ou pela espécie.' : 'Adicione sua primeira planta pelo catálogo ou identifique por foto. Depois, registre os cuidados aqui.'}</Text>
                <Pressable accessibilityRole="button" onPress={garden.plantCount ? () => setQuery('') : add} style={styles.secondary}><Text style={styles.label}>{garden.plantCount ? 'Limpar busca' : 'Escolher minha primeira planta'}</Text></Pressable>
              </View> : null}
            </View>
            </>}
          </> : <View style={[styles.empty, styles.notFound]}><Text style={styles.heading}>Jardim não encontrado</Text><Text style={styles.text}>Ele pode ter sido excluído. Seus outros jardins continuam disponíveis.</Text><Pressable accessibilityRole="button" onPress={() => router.replace('/')} style={styles.primary}><Text style={styles.primaryText}>Ver meus jardins</Text></Pressable></View>}
        </View>
      </ScrollView>
      <AppNavbar hidden={navbarHidden} />
      {garden && action ? <GardenManagementDialog key={action.mode} garden={garden} action={action} onClose={() => setAction(null)} onGardenDeleted={() => router.replace('/')} /> : null}
      {garden && lightPlant ? <LightSpotDialog gardenId={garden.id} plant={lightPlant} onClose={() => setLightPlantId(null)} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  inner: { width: '100%', maxWidth: 720, alignSelf: 'center', paddingHorizontal: 20 },
  summary: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 20 },
  summaryCopy: { flex: 1, gap: 6 },
  summaryTitle: { color: colors.ink, fontSize: 17, fontWeight: '600' },
  editButton: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  section: { marginTop: 18 },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 18 },
  tile: { flex: 1, minHeight: 56, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, padding: 12, borderRadius: 16, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  tilePrimary: { backgroundColor: colors.ink, borderColor: colors.ink },
  tilePrimaryText: { color: colors.onInk, fontSize: 15, fontWeight: '700', textAlign: 'center' },
  tileText: { color: colors.ink, fontSize: 15, fontWeight: '700', textAlign: 'center' },
  list: { gap: 14, marginTop: 28 },
  listHeader: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  heading: { color: colors.ink, fontSize: 22, fontWeight: '700', letterSpacing: -0.3 },
  count: { overflow: 'hidden', minWidth: 28, textAlign: 'center', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999, backgroundColor: colors.surfaceMuted, color: colors.textLead, fontSize: 14, fontWeight: '700' },
  label: { color: colors.ink, fontSize: 15, fontWeight: '700' },
  text: { color: colors.text, fontSize: 15, lineHeight: 24, textAlign: 'center' },
  caption: { color: colors.textSoft, fontSize: 13, marginTop: -6 },
  primary: { minHeight: 52, backgroundColor: colors.ink, borderRadius: 16, padding: 16, alignItems: 'center', justifyContent: 'center' },
  primaryText: { color: colors.onInk, fontSize: 15, fontWeight: '700', textAlign: 'center' },
  secondary: { minHeight: 52, borderWidth: 1, borderColor: colors.borderStrong, borderRadius: 16, padding: 16, alignItems: 'center', justifyContent: 'center' },
  search: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 52, paddingLeft: 16, borderRadius: 16, backgroundColor: colors.surfaceMuted },
  input: { flex: 1, paddingVertical: 16, fontSize: 16, color: colors.ink },
  clear: { minWidth: 48, minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  empty: { alignItems: 'center', gap: 16, padding: 24, borderRadius: 24, backgroundColor: colors.surface },
  notFound: { marginTop: 24 },
  pressed: { opacity: 0.75 },
});
