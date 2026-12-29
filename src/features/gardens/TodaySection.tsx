import React, { useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { PlantPhoto } from '../../components/PlantPhoto';
import { plantPhotos } from './photoStorage';
import { getTodayOverview } from './today';
import { agendaDay, shiftAgendaDate } from './careAgenda';
import { describeWaterStatus } from './watering';
import { WaterNowButton } from './WaterNowButton';
import type { GardenDetails } from './types';
import { remindersSupported } from '../reminders/scheduler';
import { useReminderSettings, useReminderSettingsLoaded } from '../reminders/settings';
import { colors } from '../../theme/tokens';
import { usePopOnTrue } from '../../hooks/usePopOnTrue';
import { claimDailyBonus, useGardensState } from './store';
import { DAILY_BONUS_POINTS, dailyBonusStatus, pointsForWater, rewardDay } from './rewards';
import { setProfileSheetOpen } from '../../components/shell/shellUiStore';
import { showSuccessToast } from '../../components/shell/successToastStore';

const COLLAPSED_COUNT = 4;

function todayLabel(now: Date, format: 'short' | 'long') {
  const text = now.toLocaleDateString('pt-BR', { weekday: format, day: 'numeric', month: format });
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function TodaySection({ gardens }: { gardens: GardenDetails[] }) {
  const router = useRouter();
  const [expanded, setExpanded] = useState(false);
  const [claiming, setClaiming] = useState(false);
  const { rewards } = useGardensState();
  const reminders = useReminderSettings();
  const remindersLoaded = useReminderSettingsLoaded();
  const now = new Date();
  const { due, tracked, next, completed } = getTodayOverview(gardens, now);
  const nextDate = next?.status.daysUntil !== undefined ? shiftAgendaDate(now, next.status.daysUntil) : undefined;
  const nextLabel = nextDate?.toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' });
  const day = rewardDay(now);
  const bonus = dailyBonusStatus(rewards, gardens, now);
  // Pequena comemoração quando a última planta do dia é regada.
  const pop = usePopOnTrue(!!tracked && !due.length);
  if (!gardens.some((garden) => garden.plantCount > 0)) return null;
  const visible = expanded ? due : due.slice(0, COLLAPSED_COUNT);
  const open = (gardenId: string, plantId: string) => router.push({ pathname: '/gardens/[id]/plants/[plantId]', params: { id: gardenId, plantId } });
  const claim = async () => {
    setClaiming(true);
    try {
      await claimDailyBonus();
      showSuccessToast('Bônus resgatado', `Você ganhou ${DAILY_BONUS_POINTS} pontos.`);
    } catch (cause) {
      showSuccessToast('Não foi possível resgatar', cause instanceof Error ? cause.message : 'Tente novamente.', { tone: 'error' });
    } finally {
      setClaiming(false);
    }
  };

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Animated.View style={[styles.headerIcon, !due.length && styles.headerIconCalm, { transform: [{ scale: pop }] }]}>
          <Ionicons name={due.length ? 'water' : 'leaf'} size={22} color={due.length ? colors.onInk : colors.accentStrong} />
        </Animated.View>
        <View style={styles.headerCopy}>
          <Text accessibilityRole="header" style={styles.title}>Para hoje</Text>
          <Text accessibilityLabel={todayLabel(now, 'long')} style={styles.date}>{todayLabel(now, 'short')}</Text>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="Ver agenda"
          onPress={() => router.push('/agenda')} style={({ pressed }) => [styles.agendaLink, pressed && styles.pressed]}>
          <Ionicons name="calendar-outline" size={16} color={colors.ink} />
          <Text style={styles.agendaLabel}>Ver agenda</Text>
        </Pressable>
      </View>

      {due.length ? <>
        <Text style={styles.lead}>{due.length === 1 ? '1 planta com rega prevista' : due.length + ' plantas com rega prevista'}</Text>
        <View style={styles.list}>
          {visible.map(({ garden, plant, status }, index) => {
            const late = status.state === 'overdue';
            const points = pointsForWater(rewards, day, garden.id, plant.id);
            return (
              <View key={garden.id + '-' + plant.id} style={[styles.row, index > 0 && styles.divider]}>
                <Pressable accessibilityRole="button" accessibilityLabel={'Abrir ' + plant.name + ', ' + garden.name + '. ' + describeWaterStatus(status)}
                  onPress={() => open(garden.id, plant.id)} style={({ pressed }) => [styles.rowMain, pressed && styles.pressed]}>
                  <PlantPhoto uri={plantPhotos.resolve(plant.imageUrl)} compact style={styles.thumb} label={'Foto de ' + plant.name} />
                  <View style={styles.rowCopy}>
                    <Text style={styles.plantName} numberOfLines={1}>{plant.name}</Text>
                    <View style={styles.meta}>
                      <View style={[styles.pill, late ? styles.pillLate : styles.pillToday]}>
                        <Text style={[styles.pillText, late ? styles.pillTextLate : styles.pillTextToday]}>{late ? 'Atrasada ' + -(status.daysUntil ?? 0) + 'd' : 'Hoje'}</Text>
                      </View>
                      <Text style={styles.garden} numberOfLines={1}>{garden.name}</Text>
                    </View>
                  </View>
                </Pressable>
                <View style={styles.waterAction}>
                  <WaterNowButton gardenId={garden.id} plant={plant} urgent points={points} showLabel />
                  {points > 0 ? <Text accessible={false} style={styles.points}>+{points} pontos</Text> : null}
                </View>
              </View>
            );
          })}
        </View>
        {due.length > COLLAPSED_COUNT ? (
          <Pressable accessibilityRole="button" onPress={() => setExpanded((value) => !value)} style={styles.more}>
            <Text style={styles.moreText}>{expanded ? 'Mostrar menos' : 'Ver mais ' + (due.length - COLLAPSED_COUNT)}</Text>
            <Ionicons name={expanded ? 'chevron-up' : 'chevron-down'} size={16} color={colors.water} />
          </Pressable>
        ) : null}
      </> : (
        <View style={styles.calm}>
          <View style={styles.calmStatus}>
            <Ionicons name={nextDate || completed ? 'checkmark-circle' : 'leaf-outline'} size={26} color={colors.accentStrong} />
            <View style={styles.calmCopy}>
              <Text style={styles.calmTitle}>{nextDate ? 'Tudo em dia!' : completed ? 'Cuidados registrados' : 'Comece a acompanhar as regas'}</Text>
              <Text style={styles.calmText}>{completed
                ? completed + (completed === 1 ? ' cuidado registrado hoje' : ' cuidados registrados hoje')
                : nextDate ? 'Nenhuma rega prevista para hoje.'
                  : tracked ? 'Registre a primeira rega para ver as próximas datas.'
                    : 'Defina a frequência nas suas plantas para acompanhar as regas.'}</Text>
            </View>
          </View>
          {nextDate ? <Pressable accessibilityRole="button" accessibilityLabel={'Próxima rega, ' + nextLabel + '. Ver na agenda'}
            onPress={() => router.push({ pathname: '/agenda', params: { date: agendaDay(nextDate) } })}
            style={({ pressed }) => [styles.nextRow, styles.divider, pressed && styles.pressed]}>
            <Ionicons name="water" size={17} color={colors.water} />
            <Text style={styles.nextTitle}>Próxima rega</Text>
            <Text style={styles.nextDate}>{nextLabel}</Text>
            <Ionicons name="chevron-forward" size={16} color={colors.ink} />
          </Pressable> : null}
        </View>
      )}
      {bonus === 'available' ? (
        <Pressable accessibilityRole="button" accessibilityState={{ disabled: claiming, busy: claiming }} disabled={claiming}
          onPress={claim} style={({ pressed }) => [styles.bonus, pressed && styles.pressed]}>
          <Ionicons name="gift-outline" size={20} color={colors.onInk} />
          <Text style={styles.bonusText}>{claiming ? 'Resgatando…' : `Resgatar bônus do dia · +${DAILY_BONUS_POINTS} pontos`}</Text>
        </Pressable>
      ) : null}
      {bonus === 'pending' ? <Text style={styles.calmText}>Conclua as regas de hoje para liberar {DAILY_BONUS_POINTS} pontos de bônus.</Text> : null}
      {bonus === 'claimed' ? <Text style={styles.points}>Bônus do dia resgatado · +{DAILY_BONUS_POINTS} pontos</Text> : null}
      {remindersSupported && remindersLoaded && !reminders.enabled && tracked ? (
        <Pressable accessibilityRole="button" accessibilityLabel="Ativar lembretes de rega" onPress={() => setProfileSheetOpen(true)} style={({ pressed }) => [styles.invite, pressed && styles.pressed]}>
          <Ionicons name="notifications-outline" size={18} color={colors.sun} />
          <Text style={styles.inviteText}>Quer um aviso por dia quando for hora de regar?</Text>
          <Text style={styles.inviteAction}>Ativar</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 22, padding: 16, gap: 14, backgroundColor: colors.surfaceMuted },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  headerIcon: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.accent },
  headerIconCalm: { backgroundColor: '#d6ebcf' },
  headerCopy: { flex: 1, gap: 1 },
  title: { fontSize: 20, fontWeight: '800', color: colors.ink },
  date: { fontSize: 13, color: '#4d6470' },
  agendaLink: { minHeight: 44, maxWidth: '42%', flexDirection: 'row', alignItems: 'center', gap: 5 },
  agendaLabel: { flexShrink: 1, color: colors.ink, fontSize: 13, fontWeight: '700', textDecorationLine: 'underline' },
  lead: { fontSize: 15, fontWeight: '500', color: colors.text },
  list: { borderRadius: 20, backgroundColor: colors.surface, paddingHorizontal: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10 },
  divider: { borderTopWidth: 1, borderTopColor: '#edf1f3' },
  rowMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48 },
  thumb: { width: 48, height: 48, borderRadius: 14 },
  rowCopy: { flex: 1, gap: 4 },
  plantName: { fontSize: 16, fontWeight: '600', color: colors.ink },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  pill: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 10 },
  pillToday: { backgroundColor: '#fbf0d6' },
  pillLate: { backgroundColor: '#fbe3dd' },
  pillText: { fontSize: 12, fontWeight: '800' },
  pillTextToday: { color: '#8a5f00' },
  pillTextLate: { color: '#a3321f' },
  garden: { flexShrink: 1, fontSize: 12, color: colors.text },
  waterAction: { alignItems: 'center', gap: 4 },
  points: { fontSize: 13, color: colors.accentStrong, fontWeight: '800' },
  bonus: { minHeight: 48, borderRadius: 16, padding: 12, gap: 8, flexDirection: 'row', alignItems: 'center', backgroundColor: colors.ink },
  bonusText: { flex: 1, color: colors.onInk, fontSize: 15, fontWeight: '800' },
  more: { flexDirection: 'row', alignSelf: 'center', alignItems: 'center', gap: 4, minHeight: 40, paddingHorizontal: 12 },
  moreText: { fontSize: 14, fontWeight: '700', color: colors.water },
  calm: { paddingHorizontal: 12, borderRadius: 18, backgroundColor: colors.surface },
  calmStatus: { paddingVertical: 13, flexDirection: 'row', alignItems: 'center', gap: 10 },
  calmCopy: { flex: 1, gap: 3 },
  calmTitle: { fontSize: 16, fontWeight: '800', color: colors.ink },
  calmText: { fontSize: 14, lineHeight: 21, color: colors.text },
  nextRow: { minHeight: 48, paddingVertical: 8, flexDirection: 'row', alignItems: 'center', gap: 7 },
  nextTitle: { flex: 1, color: colors.ink, fontSize: 14, fontWeight: '700' },
  nextDate: { flexShrink: 1, color: colors.accentStrong, fontSize: 13, fontWeight: '700' },
  invite: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44, paddingHorizontal: 12, borderRadius: 14, backgroundColor: '#fff8e8' },
  inviteText: { flex: 1, fontSize: 13, lineHeight: 19, color: '#5c4a1f' },
  inviteAction: { fontSize: 13, fontWeight: '800', color: colors.ink },
  pressed: { opacity: 0.7 },
});
