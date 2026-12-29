import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';

import { AppHeader } from '../../components/shell/AppHeader';
import { openProfileSheet } from '../../components/shell/shellUiStore';
import { Button } from '../../components/ui/Button';
import { useGardenAccess } from '../account/useGardenAccess';
import { colors } from '../../theme/tokens';
import { useGardensState } from './store';
import { agendaDay, agendaWeekStart, buildCareAgenda, careStatistics, shiftAgendaDate, type AgendaEntry } from './careAgenda';
import { WaterNowButton } from './WaterNowButton';
import { calendarDaysBetween } from './watering';
import type { GardenDetails } from './types';

function parseAgendaDate(value: string | undefined) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return undefined;
  const date = new Date(value + 'T12:00:00');
  return agendaDay(date) === value && Math.abs(calendarDaysBetween(new Date(), date)) <= 366 ? date : undefined;
}

export function CareAgendaScreen() {
  const router = useRouter();
  const { id, date } = useLocalSearchParams<{ id?: string; date?: string }>();
  const { gardens } = useGardensState();
  const initialDay = parseAgendaDate(date);
  if (id) return <Redirect href={{ pathname: '/gardens/[id]', params: { id, section: 'agenda' } }} />;
  return <View style={styles.screen}>
    <AppHeader title="Agenda de cuidados" mode="back" onPressLeading={() => router.canGoBack() ? router.back() : router.replace('/profile')} />
    <ScrollView contentContainerStyle={styles.content}>
      <CareAgenda key={initialDay ? date : 'week'} selectedGardens={gardens} initialDay={initialDay} />
    </ScrollView>
  </View>;
}

const periodTabs = [{ id: 'day', label: 'Dia' }, { id: 'week', label: 'Semana' }, { id: 'month', label: 'Mês · Plus' }] as const;
type Period = typeof periodTabs[number]['id'];

const shortDate = (date: Date) => date.toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' });
const compactDate = (date: Date) => date.getDate() + ' ' + date.toLocaleDateString('pt-BR', { month: 'short' });
const weekday = (date: Date) => date.toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '');
const dayHeading = (date: Date, today: boolean) => {
  const label = today ? 'Hoje' : weekday(date);
  return label.charAt(0).toUpperCase() + label.slice(1) + (today ? ', ' : '., ') + shortDate(date);
};

function periodLabel(start: Date, period: Period) {
  if (period === 'month') return start.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
  if (period === 'day') return shortDate(start);
  const end = shiftAgendaDate(start, 6);
  return start.getMonth() === end.getMonth() && start.getFullYear() === end.getFullYear()
    ? start.getDate() + '–' + shortDate(end)
    : compactDate(start) + ' – ' + compactDate(end);
}

function careEntryLabel(entry: AgendaEntry) {
  if (entry.state === 'recorded') return 'Registrada por você';
  if (entry.state === 'overdue') return 'Rega atrasada';
  if (entry.reference === 'ai') return 'Prevista · Estimativa da IA';
  return entry.reference === 'custom' ? 'Prevista pela frequência' : 'Prevista pela referência da espécie';
}

export function CareAgenda({ selectedGardens, gardenId, initialDay }: { selectedGardens: GardenDetails[]; gardenId?: string; initialDay?: Date }) {
  const router = useRouter();
  const access = useGardenAccess();
  const { agendaPeriod, agendaAnchor, agendaSelection } = useLocalSearchParams<{ agendaPeriod?: string; agendaAnchor?: string; agendaSelection?: string }>();
  const [period, setPeriod] = useState<Period>(() => agendaPeriod === 'day' || agendaPeriod === 'week' || agendaPeriod === 'month' ? agendaPeriod : initialDay ? 'day' : 'week');
  const [anchor, setAnchor] = useState(() => parseAgendaDate(agendaAnchor) ?? initialDay ?? shiftAgendaDate(new Date(), 0));
  const [selectedDay, setSelectedDay] = useState(() => parseAgendaDate(agendaSelection) ? agendaSelection : undefined);
  const [showInfo, setShowInfo] = useState(false);
  const [showPlus, setShowPlus] = useState(false);
  const [filter, setFilter] = useState('all');
  const now = new Date();
  const todayKey = agendaDay(now);
  const activePeriod = period === 'month' && !access.plus ? 'week' : period;
  const monthly = activePeriod === 'month';
  const weekly = activePeriod === 'week';
  const days = monthly ? new Date(anchor.getFullYear(), anchor.getMonth() + 1, 0).getDate() : weekly ? 7 : 1;
  const rangeStart = monthly ? new Date(anchor.getFullYear(), anchor.getMonth(), 1, 12) : weekly ? agendaWeekStart(anchor) : anchor;
  const viewed = monthly && filter !== 'all' ? selectedGardens.filter(garden => garden.id === filter) : selectedGardens;
  const entries = buildCareAgenda(viewed, rangeStart, days, now);
  const entriesByDay = new Map<string, AgendaEntry[]>();
  for (const entry of entries) {
    const group = entriesByDay.get(entry.day);
    if (group) group.push(entry);
    else entriesByDay.set(entry.day, [entry]);
  }
  const groups = weekly && selectedDay
    ? new Map([[selectedDay, entriesByDay.get(selectedDay) ?? []]])
    : entriesByDay;
  const stats = careStatistics(viewed, now);

  const selectDay = (day: string | undefined) => {
    setSelectedDay(day);
    router.setParams({ agendaSelection: day ?? '' });
  };
  const updatePeriod = (next: Period, date: Date) => {
    setPeriod(next);
    setAnchor(date);
    setSelectedDay(undefined);
    router.setParams({ agendaPeriod: next, agendaAnchor: agendaDay(date), agendaSelection: '' });
  };
  const changePeriod = (next: Period) => {
    if (next === 'month' && !access.plus) { setShowPlus(true); return; }
    updatePeriod(next, next === 'day' && selectedDay ? new Date(selectedDay + 'T12:00:00') : anchor);
    setShowPlus(false);
  };
  const move = (direction: number) => {
    updatePeriod(activePeriod, monthly
      ? new Date(anchor.getFullYear(), anchor.getMonth() + direction, 1, 12)
      : shiftAgendaDate(anchor, weekly ? direction * 7 : direction));
  };

  return <View style={styles.section}>
    <View>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: showInfo }} accessibilityLabel="Previsão de cuidados"
        onPress={() => setShowInfo(current => !current)} style={styles.info}>
        <Ionicons name="information-circle-outline" size={20} color={colors.textSoft} />
        <Text style={styles.text}>Previsão de cuidados</Text>
      </Pressable>
      {showInfo ? <Text style={styles.infoCopy}>As próximas datas consideram que cada rega prevista será realizada. A agenda recalcula a previsão quando você registra uma rega.</Text> : null}
    </View>
    <View style={styles.tabs}>{periodTabs.map(tab =>
      <Pressable key={tab.id} accessibilityRole="button" accessibilityState={{ selected: activePeriod === tab.id }}
        onPress={() => changePeriod(tab.id)} style={[styles.tab, activePeriod === tab.id && styles.selected]}>
        <Text style={[styles.tabText, activePeriod === tab.id && styles.tabTextSelected]}>{tab.label}</Text>
      </Pressable>)}
    </View>
    {showPlus ? <View style={styles.plus}>
      <Text style={styles.heading}>Planejamento ampliado com Plus</Text>
      <Text style={styles.text}>Visão mensal e filtro por jardim na agenda geral.</Text>
      <Text style={styles.text}>{access.status === 'guest' ? 'Entre na sua conta para consultar seus benefícios.' : access.status === 'unavailable' ? 'Os benefícios estão indisponíveis neste ambiente. Você pode tentar novamente.' : access.status === 'loading' ? 'Consultando benefícios…' : access.plus ? 'Selecione Mês · Plus para abrir a agenda mensal.' : 'A assinatura será disponibilizada na etapa de lançamento.'}</Text>
      {access.status === 'guest' ? <Button label="Entrar ou criar conta" onPress={() => openProfileSheet('account')} /> : access.status === 'unavailable' ? <Button label="Tentar novamente" onPress={access.refresh} variant="soft" /> : null}
    </View> : null}
    <View style={styles.navigation}>
      <Pressable accessibilityRole="button" accessibilityLabel="Período anterior" onPress={() => move(-1)} style={styles.arrow}><Ionicons name="chevron-back" size={22} color={colors.ink} /></Pressable>
      <Text accessibilityLiveRegion="polite"
        accessibilityLabel={weekly ? rangeStart.toLocaleDateString('pt-BR', { dateStyle: 'long' }) + ' até ' + shiftAgendaDate(rangeStart, 6).toLocaleDateString('pt-BR', { dateStyle: 'long' }) : undefined}
        style={styles.periodTitle}>{periodLabel(rangeStart, activePeriod)}</Text>
      <Pressable accessibilityRole="button" accessibilityLabel="Voltar para hoje" onPress={() => updatePeriod(activePeriod, shiftAgendaDate(new Date(), 0))} style={styles.todayButton}>
        <Text style={styles.todayText}>Hoje</Text>
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel="Próximo período" onPress={() => move(1)} style={styles.arrow}><Ionicons name="chevron-forward" size={22} color={colors.ink} /></Pressable>
    </View>

    {weekly ? <View style={styles.week}>
      {Array.from({ length: 7 }, (_, offset) => {
        const date = shiftAgendaDate(rangeStart, offset);
        const key = agendaDay(date);
        const dayEntries = entriesByDay.get(key) ?? [];
        const active = selectedDay === key;
        const isToday = key === todayKey;
        const highlighted = active || (isToday && !selectedDay);
        const overdue = dayEntries.some(entry => entry.state === 'overdue');
        const planned = dayEntries.some(entry => entry.state === 'planned');
        const marker = overdue ? 'alert-circle' : planned ? 'water' : dayEntries.length ? 'checkmark-circle' : undefined;
        const tone = highlighted ? colors.onInk : overdue ? colors.danger : planned ? colors.water : colors.accentStrong;
        return <Pressable key={key} accessibilityRole="button" accessibilityState={{ selected: active }}
          accessibilityLabel={date.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }) + (isToday ? ', hoje' : '') + (marker ? ', ' + dayEntries.length + (dayEntries.length === 1 ? ' cuidado' : ' cuidados') : ', sem cuidados')}
          onPress={() => selectDay(active ? undefined : key)} style={[styles.dayTile, highlighted && styles.dayTileActive]}>
          <Text style={[styles.weekday, highlighted && styles.inverted]}>{weekday(date).toUpperCase()}</Text>
          <Text style={[styles.dayNumber, highlighted && styles.inverted]}>{date.getDate()}</Text>
          <View style={styles.marker}>{marker ? <Ionicons name={marker} size={14} color={tone} /> : null}</View>
        </Pressable>;
      })}
    </View> : null}

    {monthly && !gardenId ? <View style={styles.tabs}>{[{ id: 'all', name: 'Todos os jardins' }, ...selectedGardens].map(garden =>
      <Pressable key={garden.id} accessibilityRole="button" accessibilityState={{ selected: filter === garden.id }}
        onPress={() => setFilter(garden.id)} style={[styles.tab, filter === garden.id && styles.selected]}><Text style={styles.tabText}>{garden.name}</Text></Pressable>)}
    </View> : null}

    {!groups.size ? <View style={styles.empty}>
      <Text style={styles.heading}>Sem cuidados neste período</Text>
      <Text style={styles.text}>Defina uma frequência e registre a primeira rega para ver as próximas datas.</Text>
    </View> : Array.from(groups, ([day, dayEntries]) => {
      const plannedCount = dayEntries.filter(entry => entry.state === 'planned' && entry.careType === 'water').length;
      return <View key={day} style={styles.group}>
        <View style={styles.groupHeader}>
          <Text accessibilityRole="header" style={[styles.heading, styles.groupTitle]}>{dayHeading(new Date(day + 'T12:00:00'), day === todayKey)}</Text>
          {weekly && selectedDay ? <Pressable accessibilityRole="button" onPress={() => selectDay(undefined)} style={styles.clearDay}>
            <Text style={styles.todayText}>Ver semana inteira</Text>
          </Pressable> : null}
        </View>
        {plannedCount ? <Text style={styles.caption}>{plannedCount} {plannedCount === 1 ? 'rega prevista' : 'regas previstas'}</Text> : null}
        {dayEntries.length ? dayEntries.map(entry => {
          const plant = viewed.find(garden => garden.id === entry.gardenId)?.plants.find(item => item.id === entry.plantId);
          const recorded = entry.state === 'recorded';
          const tone = recorded ? colors.accentStrong : entry.state === 'overdue' ? colors.danger : colors.water;
          const care = entry.careType === 'water' ? 'Rega' : 'Adubação';
          const status = careEntryLabel(entry);
          return <View key={entry.id} style={styles.entry}>
            <Pressable accessibilityRole="button" accessibilityLabel={'Abrir ' + entry.plantName + '. ' + care + '. ' + status}
              onPress={() => router.push({ pathname: '/gardens/[id]/plants/[plantId]', params: { id: entry.gardenId, plantId: entry.plantId, gardenSection: 'agenda', fromAgenda: '1' } })}
              style={styles.entryMain}>
              <View style={styles.entryIcon}><Ionicons name={entry.careType === 'water' ? 'water' : 'leaf-outline'} size={22} color={tone} /></View>
              <View style={styles.entryCopy}>
                <Text style={styles.plantName}>{entry.plantName}</Text>
                <Text style={styles.caption}>{gardenId ? '' : entry.gardenName + ' · '}{care} · {status}</Text>
              </View>
            </Pressable>
            {plant && !recorded && day === todayKey
              ? <WaterNowButton gardenId={entry.gardenId} plant={plant} urgent />
              : <Ionicons name={recorded ? 'checkmark-circle-outline' : 'calendar-outline'} size={23} color={recorded ? colors.accentStrong : colors.textLead} />}
          </View>;
        }) : <Text style={styles.text}>Sem cuidados neste dia.</Text>}
      </View>;
    })}
    <Text style={styles.stats}>Últimos 7 dias · {stats.water} {stats.water === 1 ? 'rega' : 'regas'} e {stats.fertilize} {stats.fertilize === 1 ? 'adubação' : 'adubações'}</Text>
  </View>;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { width: '100%', maxWidth: 720, alignSelf: 'center', padding: 20, paddingBottom: 48 },
  section: { gap: 13 },
  info: { minHeight: 44, flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 8 },
  infoCopy: { color: colors.textSoft, fontSize: 13, lineHeight: 19, marginBottom: 4 },
  text: { color: colors.text, fontSize: 14, lineHeight: 20 },
  heading: { color: colors.ink, fontSize: 18, fontWeight: '700' },
  tabs: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  tab: { paddingHorizontal: 12, paddingVertical: 6, minHeight: 44, borderRadius: 13, borderWidth: 1, borderColor: colors.borderStrong, justifyContent: 'center' },
  selected: { backgroundColor: colors.surfaceMuted, borderColor: colors.accent },
  tabText: { color: colors.textLead, fontSize: 14, fontWeight: '600' },
  tabTextSelected: { color: colors.ink, fontWeight: '700' },
  navigation: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  arrow: { width: 40, height: 44, justifyContent: 'center', alignItems: 'center' },
  periodTitle: { flex: 1, color: colors.ink, fontSize: 16, fontWeight: '700', textAlign: 'center' },
  todayButton: { minHeight: 44, paddingHorizontal: 6, justifyContent: 'center' },
  todayText: { color: colors.accentStrong, fontSize: 14, fontWeight: '700' },
  week: { flexDirection: 'row', gap: 3 },
  dayTile: { flex: 1, minHeight: 67, paddingVertical: 6, gap: 2, alignItems: 'center', justifyContent: 'center', borderRadius: 12, borderWidth: 1, borderColor: colors.border },
  dayTileActive: { backgroundColor: colors.ink, borderColor: colors.ink },
  weekday: { color: colors.textLead, fontSize: 10, fontWeight: '700' },
  dayNumber: { color: colors.ink, fontSize: 17, fontWeight: '700' },
  inverted: { color: colors.onInk },
  marker: { height: 14, justifyContent: 'center' },
  clearDay: { minHeight: 44, justifyContent: 'center' },
  empty: { padding: 16, borderRadius: 16, backgroundColor: colors.surfaceMuted, gap: 6, marginTop: 8 },
  plus: { padding: 16, borderRadius: 16, borderWidth: 1, borderColor: colors.borderStrong, gap: 8 },
  group: { gap: 8, marginTop: 8 },
  groupHeader: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', columnGap: 8 },
  groupTitle: { flexShrink: 1 },
  entry: { padding: 10, borderRadius: 16, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, flexDirection: 'row', alignItems: 'center', gap: 8 },
  entryMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44 },
  entryIcon: { width: 36, height: 34, alignItems: 'center', justifyContent: 'center', borderRightWidth: 1, borderRightColor: colors.border },
  entryCopy: { flex: 1, gap: 3 },
  plantName: { color: colors.ink, fontSize: 16, fontWeight: '700' },
  caption: { color: colors.textSoft, fontSize: 13, lineHeight: 18 },
  stats: { color: colors.textSoft, fontSize: 12, marginTop: 4 },
});
