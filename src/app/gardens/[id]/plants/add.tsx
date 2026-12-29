import React, { useMemo, useRef, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import { AppHeader } from '../../../../components/shell/AppHeader';
import { showSuccessToast } from '../../../../components/shell/successToastStore';
import { plantCatalog } from '../../../../features/gardens/catalog';
import type { PlantCatalogCategory, PlantCatalogItem } from '../../../../features/gardens/types';
import { addPlantToGarden, useGardenDetails } from '../../../../features/gardens/store';
import { spotLabel } from '../../../../features/gardens/light';
import { normalizePlantName } from '../../../../features/gardens/careProfiles';
import { GardenIdentityIcon, gardenToneColors } from '../../../../features/gardens/icons';
import { launchPhotoOnOpen } from '../../../../features/plant-identification/photoLaunch';
import { ScanPlantCard } from '../../../../features/plant-identification/ScanPlantCard';
import type { PhotoSource } from '../../../../features/plant-analysis/photoSelection';
import { colors } from '../../../../theme/tokens';

const categories: { label: string; value: PlantCatalogCategory }[] = [
  { label: 'Todas', value: 'all' },
  { label: 'Folhagens', value: 'foliage' },
  { label: 'Resistentes', value: 'resilient' },
];

function CatalogCard({ item, disabled, singleColumn, onAdd }: {
  item: PlantCatalogItem; disabled: boolean; singleColumn: boolean; onAdd: () => void;
}) {
  const [imageFailed, setImageFailed] = useState(false);
  return (
    <View style={[styles.card, singleColumn && styles.wideCard]}>
      <View style={styles.photo}>
        <Ionicons name="leaf-outline" size={42} color={colors.accent} />
        {!imageFailed ? <Image source={{ uri: item.imageUrl }} style={StyleSheet.absoluteFill} onError={() => setImageFailed(true)} /> : null}
      </View>
      <View style={styles.cardBody}>
        <View style={styles.cardCopy}>
          <Text style={styles.plantName}>{item.name}</Text>
          {item.scientificName ? <Text style={styles.scientific}>{item.scientificName}</Text> : null}
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel={'Adicionar ' + item.name} accessibilityState={{ disabled }}
          disabled={disabled} onPress={onAdd} style={({ pressed }) => [styles.addButton, disabled && styles.disabled, pressed && styles.pressed]}>
          <Ionicons name="add" size={20} color={colors.ink} /><Text style={styles.addText}>Adicionar</Text>
        </Pressable>
      </View>
    </View>
  );
}

export default function AddPlantsScreen() {
  const router = useRouter();
  const { width, fontScale } = useWindowDimensions();
  const params = useLocalSearchParams<{ id?: string | string[] }>();
  const id = Array.isArray(params.id) ? params.id[0] : params.id;
  const garden = useGardenDetails(id);
  const savingRef = useRef(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<PlantCatalogCategory>('all');
  const filteredPlants = useMemo(() => plantCatalog.filter(item => {
    const normalizedQuery = normalizePlantName(query);
    return (selectedCategory === 'all' || item.category === selectedCategory) &&
      (!normalizedQuery || normalizePlantName([item.name, item.subtitle, item.scientificName ?? '', ...(item.aliases ?? [])].join(' ')).includes(normalizedQuery));
  }), [query, selectedCategory]);

  const scan = (source: PhotoSource) => {
    if (!id || !garden || savingRef.current) return;
    launchPhotoOnOpen(source);
    router.push({ pathname: '/gardens/[id]/plants/scan', params: { id } });
  };

  const handleAdd = async (item: PlantCatalogItem) => {
    if (!id || !garden || savingRef.current) return;
    savingRef.current = true;
    setSaving(true);
    setSaveError(null);
    try {
      const plant = await addPlantToGarden(id, item);
      showSuccessToast('Planta adicionada', `${plant.name} agora faz parte de ${garden.name}.`);
      router.replace({ pathname: '/gardens/[id]/plants/[plantId]', params: { id, plantId: plant.id } });
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : 'Não foi possível salvar a planta.');
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  };

  return (
    <View style={styles.screen}>
      <AppHeader title="Adicionar plantas" mode="back" onPressLeading={() => { if (!savingRef.current) { if (garden) router.replace({ pathname: '/gardens/[id]', params: { id: garden.id } }); else router.replace('/'); } }} />
      <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
        <View style={styles.gardenRow}>
          {garden ? <GardenIdentityIcon icon={garden.icon} size={20} color={gardenToneColors(garden.tone).icon} /> : null}
          <Text style={styles.gardenLabel}><Text style={styles.gardenName}>{garden?.name ?? 'Jardim não encontrado'}</Text>{garden?.defaultLightSpot ? ' · luz padrão: ' + spotLabel(garden.defaultLightSpot).toLowerCase() : ''}</Text>
        </View>
        <ScanPlantCard disabled={saving || !garden} onChoose={scan} />
        <Text accessibilityRole="header" style={styles.sectionTitle}>Ou escolha no catálogo</Text>
        {saveError ? <Text accessibilityRole="alert" style={styles.error}>{saveError}</Text> : null}
        {saving ? <Text accessibilityLiveRegion="polite" style={styles.text}>Salvando planta...</Text> : null}
        <View style={styles.search}>
          <Ionicons name="search-outline" size={20} color={colors.text} />
          <TextInput value={query} onChangeText={setQuery} placeholder="Buscar nome ou espécie" accessibilityLabel="Buscar plantas no catálogo"
            placeholderTextColor={colors.text} style={styles.searchInput} />
          {query ? <Pressable accessibilityRole="button" accessibilityLabel="Limpar busca" onPress={() => setQuery('')} style={styles.clearSearch}>
            <Ionicons name="close-circle" size={20} color={colors.text} />
          </Pressable> : null}
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categories}>
          {categories.map(category => <Pressable key={category.value} accessibilityRole="button"
            accessibilityState={{ selected: selectedCategory === category.value }}
            style={[styles.chip, selectedCategory === category.value && styles.activeChip]} onPress={() => setSelectedCategory(category.value)}>
            <Text style={[styles.chipText, selectedCategory === category.value && styles.activeChipText]}>{category.label}</Text>
          </Pressable>)}
        </ScrollView>
        {filteredPlants.length === 0 ? <View style={styles.empty}>
          <Ionicons name="search-outline" size={32} color={colors.accent} />
          <Text style={styles.sectionTitle}>Nenhuma planta encontrada</Text>
          <Text style={styles.text}>Tente outro nome ou escaneie a planta com uma foto.</Text>
          <Pressable accessibilityRole="button" style={styles.textButton} onPress={() => { setQuery(''); setSelectedCategory('all'); }}>
            <Text style={styles.buttonText}>Limpar filtros</Text>
          </Pressable>
        </View> : null}
        <View style={styles.grid}>
          {filteredPlants.map(item => <CatalogCard key={item.id} item={item} disabled={saving || !garden}
            singleColumn={width < 350 || fontScale > 1.3} onAdd={() => handleAdd(item)} />)}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { width: '100%', maxWidth: 720, alignSelf: 'center', padding: 20, paddingBottom: 40, gap: 18 },
  gardenRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  gardenLabel: { flex: 1, color: colors.text, fontSize: 14, lineHeight: 20 },
  gardenName: { color: colors.ink, fontWeight: '700' },
  text: { color: colors.text, fontSize: 14, lineHeight: 22 },
  error: { color: '#ba1a1a', fontSize: 14, lineHeight: 22 },
  search: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 54, backgroundColor: colors.surface, borderWidth: 1, borderColor: '#dce3d5', borderRadius: 16, paddingHorizontal: 14 },
  searchInput: { flex: 1, minWidth: 0, fontSize: 15, color: colors.ink, paddingVertical: 14 },
  clearSearch: { width: 48, minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  sectionTitle: { color: colors.ink, fontSize: 20, fontWeight: '800' },
  categories: { gap: 10 },
  chip: { borderRadius: 24, minHeight: 48, paddingHorizontal: 18, justifyContent: 'center', borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
  activeChip: { borderColor: colors.ink, backgroundColor: colors.leafTint },
  chipText: { color: colors.text, fontSize: 14, fontWeight: '600' },
  activeChipText: { color: colors.ink, fontWeight: '700' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 14 },
  card: { width: '48%', borderRadius: 20, overflow: 'hidden', backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  wideCard: { width: '100%' },
  photo: { height: 120, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surfaceMuted },
  cardBody: { flex: 1, padding: 12, gap: 10 },
  cardCopy: { flex: 1, gap: 2 },
  plantName: { color: colors.ink, fontSize: 16, lineHeight: 21, fontWeight: '700' },
  scientific: { color: colors.text, fontSize: 13, lineHeight: 18, fontStyle: 'italic' },
  addButton: { minHeight: 48, paddingHorizontal: 10, paddingVertical: 10, borderRadius: 12, backgroundColor: '#e9efe4', flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', gap: 6 },
  addText: { color: colors.ink, fontSize: 14, fontWeight: '700' },
  empty: { padding: 22, borderRadius: 22, backgroundColor: colors.surface, gap: 12 },
  textButton: { minHeight: 48, paddingVertical: 12, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
  buttonText: { color: colors.ink, fontSize: 14, fontWeight: '700' },
  disabled: { opacity: 0.5 },
  pressed: { opacity: 0.75 },
});
