import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';

import { Button } from '../../components/ui/Button';
import { colors } from '../../theme/tokens';
import { useGardenAccess } from '../account/useGardenAccess';
import type { GardenDetails } from './types';
import { careStatistics } from './careAgenda';
import { lastPlantCare } from './careActivity';
import { describeWaterStatus, getWaterStatus, compareWaterUrgency } from './watering';
import { getLightStatus, spotPhrase } from './light';
import { progressPhotos } from './plantProgress';

export function GardenOverview({ garden }: { garden: GardenDetails }) {
  const router = useRouter();
  const access = useGardenAccess();
  const { plants } = garden;
  const stats = careStatistics([garden]);
  const covered = plants.filter(plant => progressPhotos(plant).length > 0).length;
  const ordered = [...plants].sort((a, b) => compareWaterUrgency(getWaterStatus(a), getWaterStatus(b)));
  return <View style={styles.section}>
    <View style={styles.summary}>
      <Text style={styles.heading}>Sua rotina</Text>
      <Text style={styles.text}>{plants.length} {plants.length === 1 ? 'planta' : 'plantas'} · {stats.total} {stats.total === 1 ? 'cuidado registrado' : 'cuidados registrados'} · {stats.photos} {stats.photos === 1 ? 'foto' : 'fotos'} de evolução</Text>
      <Text style={styles.text}>Últimos 7 dias · {stats.water} regas e {stats.fertilize} adubações</Text>
    </View>
    {plants.length ? <>
      <Text accessibilityRole="header" style={styles.heading}>Acompanhar agora</Text>
      {ordered.map(plant => {
        const light = getLightStatus(plant);
        const water = getWaterStatus(plant);
        const album = progressPhotos(plant);
        const lastFertilize = lastPlantCare(plant, 'fertilize');
        return <View key={plant.id} style={styles.card}>
          <Text style={styles.heading}>{plant.name}</Text>
          <Text style={styles.text}>{describeWaterStatus(water)}</Text>
          <Text style={styles.text}>{light.spot ? spotPhrase(light.spot) : 'Local de luz ainda não informado'}</Text>
          <Text style={styles.text}>{lastFertilize ? 'Adubação registrada em ' + new Date(lastFertilize.occurredAt).toLocaleDateString('pt-BR') : 'Sem adubação registrada'}</Text>
          <Text style={styles.text}>{album.length >= 2 ? `${album.length} fotos disponíveis para comparar` : album.length === 1 ? 'Adicione outra foto para acompanhar a evolução' : 'Registre uma foto própria e atual para iniciar o acompanhamento'}</Text>
          <Button label="Ver evolução" accessibilityLabel={'Ver evolução de ' + plant.name} icon="images-outline" variant="soft" onPress={() => router.push({ pathname: '/gardens/[id]/plants/[plantId]', params: { id: garden.id, plantId: plant.id, section: 'evolution', gardenSection: 'overview' } })} />
        </View>;
        })}
        <View style={styles.analysis}>
          <Text accessibilityRole="header" style={styles.heading}>Análise completa com IA</Text>
          <Text style={styles.text}>{covered} de {plants.length} plantas com fotos próprias no álbum. A comparação ao longo do tempo exige pelo menos duas fotos por planta.</Text>
          <Text style={styles.text}>A análise por IA será disponibilizada após configurar o serviço e os limites de uso. Ela usará as fotos selecionadas e seus registros para sugerir observações e próximos passos.</Text>
          <Text style={styles.text}>{access.status === 'guest' ? 'Entre na conta para consultar benefícios Plus e créditos.' : access.status === 'ready' ? `${access.plus ? 'Acesso Plus ativo' : 'Conta gratuita'} · ${access.credits} créditos disponíveis` : 'Não foi possível consultar os benefícios neste ambiente.'}</Text>
          {access.status === 'guest' ? <Button label="Entrar ou criar conta" variant="secondary" onPress={() => router.push('/account')} /> : access.status === 'unavailable' ? <Button label="Consultar benefícios novamente" variant="secondary" onPress={access.refresh} /> : null}
        </View>
      </> : <Text style={styles.text}>Adicione plantas ao jardim para acompanhar os cuidados e a evolução.</Text>}
  </View>;
}

const styles = StyleSheet.create({
  section: { gap: 14 },
  heading: { color: colors.ink, fontSize: 19, fontWeight: '600' },
  text: { color: colors.text, fontSize: 15, lineHeight: 23 },
  summary: { padding: 20, gap: 10, borderRadius: 22, backgroundColor: colors.surfaceMuted },
  card: { padding: 18, gap: 12, borderRadius: 22, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
  analysis: { padding: 20, gap: 14, borderRadius: 22, borderWidth: 1, borderColor: colors.borderStrong },
});
