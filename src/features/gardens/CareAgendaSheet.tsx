import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

import { PlantPhoto } from '../../components/PlantPhoto';
import { SuccessToastHost } from '../../components/shell/SuccessToastHost';
import { closeAgendaSheet, rememberAgenda, useShellUi, type AgendaView } from '../../components/shell/shellUiStore';
import { BottomSheet } from '../../components/ui/BottomSheet';
import { Button } from '../../components/ui/Button';
import { colors, minTouch, radius } from '../../theme/tokens';
import { agendaDay, agendaWeekStart, buildCareAgenda, careStatistics, lastCareBefore, shiftAgendaDate, type AgendaEntry } from './careAgenda';
import { GardenIdentityIcon, gardenToneColors } from './icons';
import { plantPhotos } from './photoStorage';
import { useGardensState } from './store';
import type { GardenPlant } from './types';
import { WaterNowButton } from './WaterNowButton';
import { getWaterStatus } from './watering';

const ALL_GARDENS = 'Todos os jardins';

const parseDay = (day: string) => new Date(day + 'T12:00:00');
const shortDate = (date: Date) => date.toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' });
const compactDate = (date: Date) => date.getDate() + ' ' + date.toLocaleDateString('pt-BR', { month: 'short' });
const weekday = (date: Date) => date.toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '');
const dayHeading = (date: Date, today: boolean) => {
  const label = today ? 'Hoje' : weekday(date);
  return label.charAt(0).toUpperCase() + label.slice(1) + (today ? ', ' : '., ') + shortDate(date);
};

function weekLabel(start: Date) {
  const end = shiftAgendaDate(start, 6);
  return start.getMonth() === end.getMonth() ? start.getDate() + '–' + shortDate(end) : compactDate(start) + ' – ' + compactDate(end);
}

function entryStatus(entry: AgendaEntry, isToday: boolean) {
  if (entry.careType === 'fertilize') return 'Adubação registrada';
  if (entry.state === 'recorded') return 'Rega registrada';
  if (entry.state === 'overdue') return 'Rega atrasada';
  return isToday ? 'Regar hoje' : 'Rega prevista';
}

/** Rendered once in the root layout; every shortcut opens the same agenda with its own filter. */
export function CareAgendaSheetHost() {
  const { agenda } = useShellUi();
  return agenda ? <CareAgendaSheet initial={agenda} /> : null;
}

function CareAgendaSheet({ initial }: { initial: AgendaView }) {
  const router = useRouter();
  const { gardens } = useGardensState();
  const now = new Date();
  const todayKey = agendaDay(now);
  const [gardenId, setGardenId] = useState(initial.gardenId);
  const [choosing, setChoosing] = useState(false);
  const [week, setWeek] = useState(() => agendaDay(agendaWeekStart(parseDay(initial.week ?? initial.day ?? todayKey))));
  const [selectedDay, setSelectedDay] = useState(initial.day);
  const [showInfo, setShowInfo] = useState(false);

  const garden = gardens.find(item => item.id === gardenId);
  const viewed = garden ? [garden] : gardens;
  const start = parseDay(week);
  const currentWeek = week === agendaDay(agendaWeekStart(now));
  const past = agendaDay(shiftAgendaDate(start, 6)) < todayKey;
  const byDay = new Map<string, AgendaEntry[]>();
  for (const entry of buildCareAgenda(viewed, start, 7, now)) byDay.set(entry.day, [...byDay.get(entry.day) ?? [], entry]);
  // This week starts from today: earlier days keep a check mark and open on tap.
  const groups = selectedDay ? [[selectedDay, byDay.get(selectedDay) ?? []] as const]
    : [...byDay].filter(([day]) => !currentWeek || day >= todayKey);
  const stats = careStatistics(viewed, now);
  const tracked = viewed.some(item => item.plants.some(plant => getWaterStatus(plant, now).daysUntil !== undefined));
  const previous = groups.length ? undefined : lastCareBefore(viewed, start);
  const hasForecast = [...byDay.values()].some(entries => entries.some(entry => entry.state === 'planned'));

  const showWeek = (date: Date, day?: string) => { setWeek(agendaDay(agendaWeekStart(date))); setSelectedDay(day); };
  const chooseGarden = (id: string | undefined) => { setGardenId(id); setChoosing(false); };

  return <BottomSheet closeLabel="Fechar agenda" onClose={closeAgendaSheet} overlay={<SuccessToastHost inPanel />}
    header={<Text accessibilityRole="header" style={styles.title}>Agenda de cuidados</Text>}>
    {(dismiss) => <>
      {gardens.length > 1 ? <View style={styles.filter}>
        <Pressable accessibilityRole="button" accessibilityLabel={'Jardim: ' + (garden?.name ?? ALL_GARDENS) + '. Trocar'} accessibilityState={{ expanded: choosing }}
          onPress={() => setChoosing(!choosing)} style={styles.filterRow}>
          {garden ? <GardenIdentityIcon icon={garden.icon} size={22} color={gardenToneColors(garden.tone).icon} /> : <Ionicons name="leaf-outline" size={22} color={colors.accent} />}
          <Text numberOfLines={1} style={styles.filterText}>{garden?.name ?? ALL_GARDENS}</Text>
          <Ionicons name={choosing ? 'chevron-up' : 'chevron-down'} size={20} color={colors.ink} />
        </Pressable>
        {choosing ? [undefined, ...gardens].map(item => {
          const selected = item?.id === garden?.id;
          return <Pressable key={item?.id ?? 'all'} accessibilityRole="radio" accessibilityLabel={item?.name ?? ALL_GARDENS} accessibilityState={{ checked: selected }}
            onPress={() => chooseGarden(item?.id)} style={[styles.filterRow, styles.option]}>
            <Text numberOfLines={1} style={[styles.filterText, styles.optionText, selected && styles.optionSelected]}>{item?.name ?? ALL_GARDENS}</Text>
            {selected ? <Ionicons name="checkmark" size={20} color={colors.accentStrong} /> : null}
          </Pressable>;
        }) : null}
      </View> : null}

      <View style={styles.calendar}>
        <View style={styles.navigation}>
          <Pressable accessibilityRole="button" accessibilityLabel="Semana anterior" onPress={() => showWeek(shiftAgendaDate(start, -7))} style={styles.arrow}><Ionicons name="chevron-back" size={22} color={colors.ink} /></Pressable>
          <Text accessibilityLiveRegion="polite" accessibilityLabel={start.toLocaleDateString('pt-BR', { dateStyle: 'long' }) + ' até ' + shiftAgendaDate(start, 6).toLocaleDateString('pt-BR', { dateStyle: 'long' })} style={styles.week}>{weekLabel(start)}</Text>
          <Pressable accessibilityRole="button" accessibilityLabel="Voltar para hoje" onPress={() => showWeek(new Date())} style={styles.textButton}><Text style={styles.linkText}>Hoje</Text></Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel="Próxima semana" onPress={() => showWeek(shiftAgendaDate(start, 7))} style={styles.arrow}><Ionicons name="chevron-forward" size={22} color={colors.ink} /></Pressable>
        </View>
        <View style={styles.days}>
          {Array.from({ length: 7 }, (_, offset) => {
            const date = shiftAgendaDate(start, offset);
            const key = agendaDay(date);
            const entries = byDay.get(key) ?? [];
            const active = selectedDay === key;
            const isToday = key === todayKey;
            const highlighted = active || (isToday && !selectedDay);
            const overdue = entries.some(entry => entry.state === 'overdue');
            const planned = entries.some(entry => entry.state === 'planned');
            const marker = overdue ? 'alert-circle' : planned ? 'water' : entries.length ? 'checkmark-circle' : undefined;
            const tone = highlighted ? colors.onInk : overdue ? colors.danger : planned ? colors.water : colors.accentStrong;
            return <Pressable key={key} accessibilityRole="button" accessibilityState={{ selected: active }}
              accessibilityLabel={date.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }) + (isToday ? ', hoje' : '') + (entries.length ? ', ' + entries.length + (entries.length === 1 ? ' cuidado' : ' cuidados') : ', sem cuidados')}
              onPress={() => setSelectedDay(active ? undefined : key)} style={[styles.day, isToday && styles.dayToday, highlighted && styles.dayActive]}>
              <Text style={[styles.weekday, highlighted && styles.inverted]}>{weekday(date).toUpperCase()}</Text>
              <Text style={[styles.dayNumber, highlighted && styles.inverted]}>{date.getDate()}</Text>
              <View style={styles.marker}>{marker ? <Ionicons name={marker} size={14} color={tone} /> : null}</View>
            </Pressable>;
          })}
        </View>
      </View>

      {groups.length ? groups.map(([day, entries]) => {
        const isToday = day === todayKey;
        return <View key={day} style={styles.group}>
          <View style={styles.groupHeader}>
            <Text accessibilityRole="header" style={styles.heading}>{dayHeading(parseDay(day), isToday)}</Text>
            {selectedDay ? <Pressable accessibilityRole="button" onPress={() => setSelectedDay(undefined)} style={styles.textButton}><Text style={styles.linkText}>Ver semana inteira</Text></Pressable> : null}
          </View>
          {entries.length ? entries.map(entry => <AgendaCard key={entry.id} entry={entry} isToday={isToday} showGarden={!garden}
            plant={viewed.find(item => item.id === entry.gardenId)?.plants.find(item => item.id === entry.plantId)}
            onOpen={() => dismiss(() => {
              rememberAgenda({ gardenId, week, day: selectedDay });
              router.push({ pathname: '/gardens/[id]/plants/[plantId]', params: { id: entry.gardenId, plantId: entry.plantId, fromAgenda: '1' } });
            })} />)
            : <Text style={styles.text}>{day < todayKey ? 'Nenhum cuidado registrado neste dia.' : 'Nenhum cuidado previsto para este dia.'}</Text>}
        </View>;
      }) : <View style={styles.empty}>
        <Ionicons name="calendar-outline" size={26} color={colors.ink} />
        <View style={styles.emptyCopy}>
          <Text style={styles.heading}>{past ? 'Nenhum cuidado registrado' : 'Sem cuidados previstos'}</Text>
          <Text style={styles.text}>{past ? 'Não há registros nesta semana.' : tracked ? 'Nenhuma rega cai nestes dias.' : 'Defina uma frequência e registre a primeira rega para ver as próximas datas.'}</Text>
        </View>
      </View>}
      {past && previous ? <Button label={'Ver cuidados de ' + shortDate(previous)} variant="soft" onPress={() => showWeek(previous)} /> : null}

      <View>
        <Text style={styles.caption}>Últimos 7 dias · {stats.water} {stats.water === 1 ? 'rega' : 'regas'} e {stats.fertilize} {stats.fertilize === 1 ? 'adubação' : 'adubações'}</Text>
        {hasForecast ? <Pressable accessibilityRole="button" accessibilityState={{ expanded: showInfo }} onPress={() => setShowInfo(!showInfo)} style={styles.info}>
          <Ionicons name="information-circle-outline" size={18} color={colors.textSoft} />
          <Text style={styles.caption}>Como a previsão funciona</Text>
        </Pressable> : null}
        {showInfo && hasForecast ? <Text style={styles.caption}>As próximas datas consideram que cada rega prevista será realizada. A agenda recalcula tudo quando você registra uma rega.</Text> : null}
      </View>
    </>}
  </BottomSheet>;
}

function AgendaCard({ entry, plant, isToday, showGarden, onOpen }: { entry: AgendaEntry; plant?: GardenPlant; isToday: boolean; showGarden: boolean; onOpen: () => void }) {
  const recorded = entry.state === 'recorded';
  const status = entryStatus(entry, isToday);
  const estimated = !recorded && entry.reference === 'ai';
  const tone = recorded ? colors.accentStrong : entry.state === 'overdue' ? colors.danger : colors.water;
  return <View style={styles.entry}>
    <Pressable accessibilityRole="button" accessibilityLabel={'Abrir ' + entry.plantName + ', ' + entry.gardenName + '. ' + status + (estimated ? '. Estimativa da IA' : '')} onPress={onOpen} style={({ pressed }) => [styles.entryMain, pressed && styles.pressed]}>
      <PlantPhoto uri={plant ? plantPhotos.resolve(plant.imageUrl) : ''} compact style={styles.photo} label={'Foto de ' + entry.plantName} />
      <View style={styles.entryCopy}>
        <View style={styles.nameRow}>
          <Ionicons name={entry.careType === 'water' ? 'water' : 'leaf'} size={17} color={tone} />
          <Text numberOfLines={1} style={styles.plantName}>{entry.plantName}</Text>
        </View>
        <Text style={styles.caption}>{showGarden ? entry.gardenName + ' · ' : ''}{status}</Text>
        {estimated ? <Text style={styles.estimate}>Estimativa da IA</Text> : null}
      </View>
    </Pressable>
    {plant && !recorded && isToday ? <WaterNowButton gardenId={entry.gardenId} plant={plant} urgent />
      : <Ionicons name={recorded ? 'checkmark-circle-outline' : 'calendar-outline'} size={23} color={recorded ? colors.accentStrong : colors.textLead} style={styles.entryState} />}
  </View>;
}

const styles = StyleSheet.create({
  title: { flex: 1, color: colors.ink, fontSize: 22, fontWeight: '800', letterSpacing: -0.3 },
  filter: { borderRadius: radius.md, backgroundColor: colors.surfaceMuted, overflow: 'hidden' },
  filterRow: { minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16 },
  filterText: { flex: 1, color: colors.ink, fontSize: 16, fontWeight: '600' },
  option: { minHeight: minTouch, borderTopWidth: 1, borderTopColor: colors.border },
  optionText: { fontSize: 15, fontWeight: '400' },
  optionSelected: { fontWeight: '700' },
  calendar: { gap: 6 },
  navigation: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  arrow: { width: minTouch, height: minTouch, justifyContent: 'center', alignItems: 'center' },
  week: { flex: 1, color: colors.ink, fontSize: 16, fontWeight: '700', textAlign: 'center' },
  textButton: { minHeight: minTouch, paddingHorizontal: 6, justifyContent: 'center' },
  linkText: { color: colors.accentStrong, fontSize: 14, fontWeight: '700' },
  days: { flexDirection: 'row', gap: 4 },
  day: { flex: 1, minHeight: 67, paddingVertical: 6, gap: 2, alignItems: 'center', justifyContent: 'center', borderRadius: 12, borderWidth: 1, borderColor: colors.border },
  dayToday: { borderColor: colors.ink },
  dayActive: { backgroundColor: colors.ink, borderColor: colors.ink },
  weekday: { color: colors.textLead, fontSize: 10, fontWeight: '700' },
  dayNumber: { color: colors.ink, fontSize: 17, fontWeight: '700' },
  inverted: { color: colors.onInk },
  marker: { height: 14, justifyContent: 'center' },
  group: { gap: 8 },
  groupHeader: { minHeight: 32, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', columnGap: 8 },
  heading: { color: colors.ink, fontSize: 18, fontWeight: '700' },
  text: { color: colors.text, fontSize: 14, lineHeight: 20 },
  caption: { color: colors.textSoft, fontSize: 13, lineHeight: 19 },
  entry: { padding: 10, borderRadius: radius.md, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, flexDirection: 'row', alignItems: 'center', gap: 8 },
  entryMain: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 12 },
  photo: { width: 56, height: 56, borderRadius: 14 },
  entryCopy: { flex: 1, minWidth: 0, gap: 3 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  plantName: { flexShrink: 1, color: colors.ink, fontSize: 16, fontWeight: '700' },
  estimate: { alignSelf: 'flex-start', overflow: 'hidden', marginTop: 2, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8, backgroundColor: colors.aiTint, color: colors.ai, fontSize: 12, fontWeight: '700' },
  entryState: { width: minTouch, textAlign: 'center' },
  empty: { flexDirection: 'row', gap: 14, padding: 16, borderRadius: radius.md, backgroundColor: colors.surfaceMuted },
  emptyCopy: { flex: 1, gap: 4 },
  info: { minHeight: 44, flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 6 },
  pressed: { opacity: 0.75 },
});
