import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

import { PlantPhoto } from '../../components/PlantPhoto';
import { Button } from '../../components/ui/Button';
import { colors } from '../../theme/tokens';
import { careStatistics } from './careAgenda';
import { getLightStatus } from './light';
import { plantPhotos } from './photoStorage';
import { progressPhotos } from './plantProgress';
import { compareWaterUrgency, describeWaterStatus, getWaterStatus } from './watering';
import { WaterNowButton } from './WaterNowButton';
import type { GardenDetails } from './types';

export function GardenOverview({ garden }: { garden: GardenDetails }) {
  const router = useRouter();
  const [choosingPlant, setChoosingPlant] = useState(false);
  const now = new Date();
  const stats = careStatistics([garden], now);
  const plants = garden.plants.map(plant => ({
    plant, water: getWaterStatus(plant, now), light: getLightStatus(plant), photos: progressPhotos(plant),
  }));
  const attention = plants.filter(({ water, light }) => water.state === 'due' || water.state === 'overdue' || light.fit === 'poor')
    .sort((a, b) => compareWaterUrgency(a.water, b.water));
  const withPhotos = plants.filter(({ photos }) => photos.length > 0);
  const withoutPhotos = plants.filter(({ photos }) => photos.length === 0);
  const openPlant = (plantId: string, section: 'care' | 'evolution', addPhoto = false) => router.push({
    pathname: '/gardens/[id]/plants/[plantId]',
    params: { id: garden.id, plantId, section, gardenSection: 'overview', ...(addPhoto ? { addPhoto: '1' } : {}) },
  });

  return <View style={styles.section}>
    <View style={styles.group}>
      <Text accessibilityRole="header" style={styles.heading}>Últimos 7 dias</Text>
      <View style={styles.stats}>
        <View style={styles.metric}>
          <Ionicons name="water-outline" size={22} color={colors.water} />
          <Text style={styles.value}>{stats.water}</Text>
          <Text style={styles.caption}>{stats.water === 1 ? 'Rega' : 'Regas'}</Text>
        </View>
        <View style={styles.metric}>
          <Ionicons name="leaf-outline" size={22} color={colors.accentStrong} />
          <Text style={styles.value}>{stats.fertilize}</Text>
          <Text style={styles.caption}>{stats.fertilize === 1 ? 'Adubação' : 'Adubações'}</Text>
        </View>
      </View>
    </View>

    <View style={styles.group}>
      <Text accessibilityRole="header" style={styles.heading}>Precisa de atenção</Text>
      {attention.length ? attention.map(({ plant, water, light }) => {
        const needsWater = water.state === 'due' || water.state === 'overdue';
        const estimatedWater = water.plan?.source === 'species' && water.plan.referenceSource === 'ai';
        return <View key={plant.id} style={styles.card}>
          <Pressable accessibilityRole="button" accessibilityLabel={'Abrir cuidados de ' + plant.name}
            onPress={() => openPlant(plant.id, 'care')} style={styles.cardMain}>
            <PlantPhoto uri={plantPhotos.resolve(plant.imageUrl)} compact style={styles.photo} />
            <View style={styles.copy}>
              <Text style={styles.name}>{plant.name}</Text>
              {needsWater ? <Text style={[styles.caption, water.state === 'overdue' && styles.overdue]}>
                {describeWaterStatus(water)}{estimatedWater ? ' · Estimativa da IA' : ''}
              </Text> : null}
              {light.fit === 'poor' ? <Text style={styles.caption}>
                Rever local de luz{light.referenceSource === 'ai' ? ' · Estimativa da IA' : ''}
              </Text> : null}
            </View>
          </Pressable>
          {needsWater ? <WaterNowButton gardenId={garden.id} plant={plant} showLabel urgent />
            : <Ionicons name="chevron-forward" size={16} color={colors.textLead} />}
        </View>;
      }) : <Text style={styles.caption}>{plants.length ? 'Nenhuma rega pendente ou revisão de luz indicada.' : 'Adicione uma planta para acompanhar os cuidados.'}</Text>}
    </View>

    <View style={styles.group}>
      <Text accessibilityRole="header" style={styles.heading}>Evolução das plantas</Text>
      <Text style={styles.caption}>{withPhotos.length} de {plants.length} {plants.length === 1 ? 'planta' : 'plantas'} com fotos no álbum</Text>
      {withPhotos.map(({ plant, photos }) =>
        <Pressable key={plant.id} accessibilityRole="button" accessibilityLabel={'Ver evolução de ' + plant.name}
          onPress={() => openPlant(plant.id, 'evolution')} style={styles.card}>
          <PlantPhoto uri={plantPhotos.resolve(photos[photos.length - 1].uri)} compact style={styles.photo} />
          <View style={styles.copy}>
            <Text style={styles.name}>{plant.name}</Text>
            <Text style={styles.caption}>{photos.length} {photos.length === 1 ? 'foto' : 'fotos'}</Text>
          </View>
          <Ionicons name="chevron-forward" size={16} color={colors.textLead} />
        </Pressable>)}
      {withoutPhotos.length ? <Button label={choosingPlant ? 'Fechar escolha de planta' : 'Adicionar primeira foto'}
        icon="camera-outline" variant="secondary" onPress={() => {
          if (withoutPhotos.length === 1) openPlant(withoutPhotos[0].plant.id, 'evolution', true);
          else setChoosingPlant(current => !current);
        }} /> : null}
      {choosingPlant && withoutPhotos.length > 1 ? <View style={styles.group}>
        <Text style={styles.caption}>Escolha a planta para fotografar.</Text>
        {withoutPhotos.map(({ plant }) => <Pressable key={plant.id} accessibilityRole="button" accessibilityLabel={'Adicionar foto de ' + plant.name}
          style={styles.card} onPress={() => { setChoosingPlant(false); openPlant(plant.id, 'evolution', true); }}>
          <Text style={[styles.name, styles.copy]}>{plant.name}</Text>
          <Ionicons name="chevron-forward" size={16} color={colors.textLead} />
        </Pressable>)}
      </View> : null}
    </View>
  </View>;
}

const styles = StyleSheet.create({
  section: { gap: 22 },
  group: { gap: 10 },
  stats: { flexDirection: 'row', gap: 10 },
  metric: { flex: 1, alignItems: 'center', gap: 3, padding: 14, borderRadius: 16, backgroundColor: colors.surfaceMuted },
  value: { color: colors.ink, fontSize: 24, fontWeight: '800' },
  heading: { color: colors.ink, fontSize: 19, fontWeight: '700' },
  caption: { color: colors.textSoft, fontSize: 13, lineHeight: 18 },
  overdue: { color: colors.danger },
  card: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 10, borderRadius: 16, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
  cardMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44 },
  copy: { flex: 1, gap: 3 },
  name: { color: colors.ink, fontSize: 15, fontWeight: '700' },
  photo: { width: 44, height: 44, borderRadius: 10 },
});
