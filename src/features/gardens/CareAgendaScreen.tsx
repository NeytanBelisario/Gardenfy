import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';

import { AppHeader } from '../../components/shell/AppHeader';
import { Button } from '../../components/ui/Button';
import { useGardenAccess } from '../account/useGardenAccess';
import { colors } from '../../theme/tokens';
import { useGardensState } from './store';
import { agendaDay, buildCareAgenda, careStatistics, shiftAgendaDate } from './careAgenda';
import { WaterNowButton } from './WaterNowButton';
import type { GardenDetails } from './types';

export function CareAgendaScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { gardens } = useGardensState();
  if (id) return <Redirect href={{ pathname: '/gardens/[id]', params: { id, section: 'agenda' } }} />;
  return <View style={styles.screen}>
    <AppHeader title="Agenda de cuidados" mode="back" onPressLeading={() => router.canGoBack() ? router.back() : router.replace('/profile')} />
    <ScrollView contentContainerStyle={styles.content}>
      <CareAgenda selectedGardens={gardens} />
    </ScrollView>
  </View>;
}

export function CareAgenda({ selectedGardens, gardenId }: { selectedGardens: GardenDetails[]; gardenId?: string }) {
  const router = useRouter();
  const access = useGardenAccess();
  const [period, setPeriod] = useState<'day' | 'week' | 'month'>('week');
  const [start, setStart] = useState(() => shiftAgendaDate(new Date(), 0));
  const [showPlus, setShowPlus] = useState(false);
  const [filter, setFilter] = useState('all');
  const monthly = period === 'month' && access.plus;
  const activePeriod = period === 'month' && !monthly ? 'week' : period;
  const days = monthly ? new Date(start.getFullYear(), start.getMonth() + 1, 0).getDate() : period === 'day' ? 1 : 7;
  const rangeStart = monthly ? new Date(start.getFullYear(), start.getMonth(), 1, 12) : start;
  const viewed = monthly && filter !== 'all' ? selectedGardens.filter(garden => garden.id === filter) : selectedGardens;
  const entries = buildCareAgenda(viewed, rangeStart, days);
  const stats = careStatistics(viewed);
  const groups = [...new Set(entries.map(entry => entry.day))];
  const changePeriod = (next: typeof period) => {
    if (next === 'month' && !access.plus) { setShowPlus(true); return; }
    setPeriod(next); setShowPlus(false);
  };
  const move = (direction: number) => setStart(current => monthly ? new Date(current.getFullYear(), current.getMonth() + direction, 1, 12) : shiftAgendaDate(current, direction * days));
  return <View style={styles.section}>
    <Text style={styles.text}>A previsão usa sua frequência de rega e os cuidados registrados. As próximas datas consideram que cada rega prevista será realizada.</Text>
    <View style={styles.tabs}>{([{ id: 'day', label: 'Dia' }, { id: 'week', label: 'Semana' }, { id: 'month', label: 'Mês · Plus' }] as const).map(tab => <Pressable key={tab.id} accessibilityRole="button" accessibilityState={{ selected: activePeriod === tab.id }} onPress={() => changePeriod(tab.id)} style={[styles.tab, activePeriod === tab.id && styles.selected]}><Text style={styles.tabText}>{tab.label}</Text></Pressable>)}</View>
    {showPlus ? <View style={styles.plus}>
      <Text style={styles.heading}>Planejamento ampliado com Plus</Text>
      <Text style={styles.text}>Visão mensal, filtros por jardim e acompanhamento das próximas semanas. A agenda diária, semanal e os lembretes básicos continuam disponíveis.</Text>
      <Text style={styles.text}>{access.status === 'guest' ? 'Entre na sua conta para consultar seus benefícios.' : access.status === 'unavailable' ? 'Os benefícios estão indisponíveis neste ambiente. Você pode tentar novamente.' : 'A assinatura será disponibilizada na etapa de lançamento.'}</Text>
      {access.status === 'guest' ? <Button label="Entrar ou criar conta" onPress={() => router.push('/account')} /> : access.status === 'unavailable' ? <Button label="Tentar novamente" onPress={access.refresh} variant="soft" /> : null}
    </View> : null}
    <View style={styles.navigation}>
      <Pressable accessibilityRole="button" accessibilityLabel="Período anterior" onPress={() => move(-1)} style={styles.arrow}><Ionicons name="chevron-back" size={24} color={colors.ink} /></Pressable>
      <Text style={styles.heading}>{monthly ? start.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' }) : rangeStart.toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' }) + (days > 1 ? ' a ' + shiftAgendaDate(rangeStart, days - 1).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' }) : '')}</Text>
      <Pressable accessibilityRole="button" accessibilityLabel="Próximo período" onPress={() => move(1)} style={styles.arrow}><Ionicons name="chevron-forward" size={24} color={colors.ink} /></Pressable>
    </View>
    <Button label="Voltar para hoje" variant="soft" onPress={() => setStart(shiftAgendaDate(new Date(), 0))} />
    {monthly && !gardenId ? <View style={styles.filters}>{[{ id: 'all', name: 'Todos os jardins' }, ...selectedGardens].map(garden => <Pressable key={garden.id} accessibilityRole="button" accessibilityState={{ selected: filter === garden.id }} onPress={() => setFilter(garden.id)} style={[styles.tab, filter === garden.id && styles.selected]}><Text style={styles.tabText}>{garden.name}</Text></Pressable>)}</View> : null}
    <View style={styles.summary}><Text style={styles.heading}>Últimos 7 dias</Text><Text style={styles.text}>{stats.water} regas · {stats.fertilize} adubações registradas</Text></View>
    {!entries.length ? <View style={styles.summary}><Text style={styles.heading}>Sem cuidados neste período</Text><Text style={styles.text}>Defina a frequência e registre a primeira rega nas plantas para começar a prever as próximas datas.</Text></View> : groups.map(day => <View key={day} style={styles.group}>
      <Text accessibilityRole="header" style={styles.heading}>{day === agendaDay(new Date()) ? 'Hoje' : new Date(day + 'T12:00:00').toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'short' })}</Text>
      {entries.filter(entry => entry.day === day).map(entry => {
        const plant = selectedGardens.find(garden => garden.id === entry.gardenId)?.plants.find(item => item.id === entry.plantId);
        return <View key={entry.id} style={styles.entry}>
          <Pressable accessibilityRole="button" accessibilityLabel={'Abrir ' + entry.plantName} onPress={() => router.push({ pathname: '/gardens/[id]/plants/[plantId]', params: { id: entry.gardenId, plantId: entry.plantId, gardenSection: 'agenda' } })} style={styles.entryCopy}>
            <Text style={styles.plantName}>{entry.plantName}</Text>
            <Text style={styles.text}>{gardenId ? '' : entry.gardenName + ' · '}{entry.careType === 'water' ? 'Rega' : 'Adubação'}</Text>
            <Text style={styles.caption}>{entry.state === 'recorded' ? 'Registrada por você' : entry.state === 'overdue' ? 'Rega atrasada' : 'Prevista'}{entry.state !== 'recorded' ? entry.reference === 'custom' ? ' · sua frequência' : entry.reference === 'ai' ? ' · estimativa da IA' : ' · referência da espécie' : ''}</Text>
          </Pressable>
          {plant && entry.state !== 'recorded' && day === agendaDay(new Date()) ? <WaterNowButton gardenId={entry.gardenId} plant={plant} showLabel urgent /> : <Ionicons name={entry.state === 'recorded' ? 'checkmark-circle-outline' : 'calendar-outline'} size={22} color={colors.accent} />}
        </View>;
        })}
      </View>)}
  </View>;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { width: '100%', maxWidth: 720, alignSelf: 'center', padding: 20, paddingBottom: 48, gap: 18 },
  section: { gap: 16 },
  text: { color: colors.text, fontSize: 14, lineHeight: 21 },
  heading: { color: colors.ink, fontSize: 18, fontWeight: '600', flexShrink: 1 },
  tabs: { flexDirection: 'row', gap: 8 },
  tab: { padding: 12, minHeight: 48, borderRadius: 14, borderWidth: 1, borderColor: colors.borderStrong, justifyContent: 'center' },
  selected: { backgroundColor: colors.surfaceMuted, borderColor: colors.accent },
  tabText: { color: colors.ink, fontSize: 14, fontWeight: '600' },
  navigation: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  arrow: { width: 48, height: 48, justifyContent: 'center', alignItems: 'center' },
  summary: { padding: 18, borderRadius: 18, backgroundColor: colors.surfaceMuted, gap: 8 },
  plus: { padding: 18, borderRadius: 18, borderWidth: 1, borderColor: colors.borderStrong, gap: 12 },
  filters: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  group: { gap: 10 },
  entry: { padding: 14, borderRadius: 18, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, flexDirection: 'row', alignItems: 'center', gap: 12 },
  entryCopy: { flex: 1, gap: 4, minHeight: 48, justifyContent: 'center' },
  plantName: { color: colors.ink, fontSize: 16, fontWeight: '600' },
  caption: { color: colors.textSoft, fontSize: 12, lineHeight: 18 },
});
