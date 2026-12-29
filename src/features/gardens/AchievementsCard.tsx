import React, { useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { BottomSheet } from '../../components/ui/BottomSheet';
import { showSuccessToast } from '../../components/shell/successToastStore';
import { colors } from '../../theme/tokens';
import { getAchievements, type Achievement } from './achievements';
import type { AchievementId, Rewards } from './rewards';
import { claimAchievement } from './store';
import type { GardenDetails } from './types';

type ClaimProps = { busy: AchievementId | null; onClaim: (item: Achievement) => void };

function Summary({ achievements }: { achievements: Achievement[] }) {
  const done = achievements.filter((item) => item.state !== 'pending').length;
  const claimable = achievements.filter((item) => item.state === 'claimable').length;
  return <View style={styles.summary}>
    <Text style={styles.caption}>{done} de {achievements.length} concluídas{claimable > 1 ? ` · ${claimable} para resgatar` : ''}</Text>
    <View accessible={false} style={styles.segments}>
      {achievements.map((item, index) => <View key={item.id} style={[styles.segment, index < done && styles.filled]} />)}
    </View>
  </View>;
}

function ClaimRow({ item, busy, onClaim, caption }: ClaimProps & { item: Achievement; caption?: string }) {
  return <View style={styles.row}>
    <View style={styles.tile}><Ionicons name="trophy-outline" size={22} color={colors.accentStrong} /></View>
    <View style={styles.copy}>
      <Text style={styles.name}>{item.title}</Text>
      {caption ? <Text style={styles.caption}>{caption}</Text> : null}
    </View>
    <Pressable accessibilityRole="button" accessibilityLabel={`Resgatar ${item.points} pontos por ${item.title}`}
      accessibilityState={{ disabled: busy !== null, busy: busy === item.id }} disabled={busy !== null}
      onPress={() => onClaim(item)} style={({ pressed }) => [styles.claim, (pressed || busy !== null) && styles.faded]}>
      <Text style={styles.claimText}>{busy === item.id ? 'Resgatando…' : `Resgatar +${item.points}`}</Text>
    </Pressable>
  </View>;
}

function PendingRow({ item }: { item: Achievement }) {
  return <View accessible accessibilityLabel={`${item.title}. ${item.detail}. Vale ${item.points} pontos`} style={styles.row}>
    <View style={styles.icon}><Ionicons name={item.progress ? 'calendar-outline' : 'leaf-outline'} size={24} color={colors.ink} /></View>
    <View style={styles.copy}>
      <View style={styles.titleLine}>
        <Text style={[styles.name, styles.shrink]}>{item.title}</Text>
        <Text style={styles.caption}>+{item.points} pontos</Text>
      </View>
      <Text style={styles.caption}>{item.detail}</Text>
      {item.progress ? <View style={styles.track}>
        <View style={[styles.bar, { width: `${item.progress.value / item.progress.total * 100}%` }]} />
      </View> : null}
    </View>
  </View>;
}

export function AchievementsCard({ gardens, rewards }: { gardens: GardenDetails[]; rewards: Rewards }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState<AchievementId | null>(null);
  const busyRef = useRef(false);
  const [notice, setNotice] = useState<{ text: string; error?: boolean }>();
  const achievements = getAchievements(gardens, rewards);
  const claimable = achievements.filter((item) => item.state === 'claimable');
  const pending = achievements.filter((item) => item.state === 'pending');
  const claimed = achievements.filter((item) => item.state === 'claimed');

  const claim = async (item: Achievement) => {
    if (busyRef.current) return;
    busyRef.current = true; setBusy(item.id); setNotice(undefined);
    // The sheet covers the toast, so while it is open the result is shown inside it.
    try {
      await claimAchievement(item.id);
      const text = `Você ganhou ${item.points} pontos.`;
      if (open) setNotice({ text: `${item.title}: ${text.charAt(0).toLowerCase()}${text.slice(1)}` });
      else showSuccessToast('Conquista resgatada', text);
    } catch (cause) {
      const text = cause instanceof Error ? cause.message : 'Tente novamente.';
      if (open) setNotice({ text, error: true });
      else showSuccessToast('Não foi possível resgatar', text, { tone: 'error' });
    } finally {
      busyRef.current = false; setBusy(null);
    }
  };

  return <View style={styles.section}>
    <Pressable accessibilityRole="button" accessibilityLabel="Conquistas. Ver todas" onPress={() => { setNotice(undefined); setOpen(true); }}
      style={({ pressed }) => [styles.header, pressed && styles.faded]}>
      <Ionicons name="trophy-outline" size={24} color={colors.ink} />
      <Text style={styles.headerText}>Conquistas</Text>
      <Text style={styles.link}>Ver todas</Text>
      <Ionicons name="chevron-forward" size={20} color={colors.text} />
    </Pressable>
    <View style={[styles.card, styles.preview]}>
      <Summary achievements={achievements} />
      {claimable.length ? <ClaimRow item={claimable[0]} caption="Pronta para resgatar" busy={busy} onClaim={claim} /> : null}
      {pending.length ? <View style={claimable.length > 0 && styles.divider}><PendingRow item={pending[0]} /></View> : null}
      {!claimable.length && !pending.length ? <Text style={styles.done}>Você resgatou todas as conquistas.</Text> : null}
    </View>

    {open ? <BottomSheet closeLabel="Fechar conquistas" onClose={() => setOpen(false)}
      header={<View style={styles.copy}><Text accessibilityRole="header" style={styles.title}>Conquistas</Text><Summary achievements={achievements} /></View>}>
      {() => <>
        {notice ? <Text accessibilityRole={notice.error ? 'alert' : undefined} accessibilityLiveRegion="polite" style={[styles.notice, notice.error && styles.error]}>{notice.text}</Text> : null}
        {claimable.length ? <View style={styles.group}>
          <Text accessibilityRole="header" style={styles.heading}>Disponível para resgate</Text>
          <View style={[styles.card, styles.highlight]}>
            {claimable.map((item, index) => <View key={item.id} style={index > 0 && styles.divider}><ClaimRow item={item} busy={busy} onClaim={claim} /></View>)}
          </View>
        </View> : null}
        {pending.length ? <View style={styles.group}>
          <Text accessibilityRole="header" style={styles.heading}>Em andamento</Text>
          <View style={styles.card}>
            {pending.map((item, index) => <View key={item.id} style={index > 0 && styles.divider}><PendingRow item={item} /></View>)}
          </View>
        </View> : null}
        {claimed.length ? <View style={styles.group}>
          <Text accessibilityRole="header" style={styles.heading}>Resgatadas</Text>
          <View style={styles.card}>
            {claimed.map((item, index) => <View key={item.id} accessible accessibilityLabel={`${item.title}. Resgatada, ${item.points} pontos`} style={[styles.row, index > 0 && styles.divider]}>
              <View style={styles.check}><Ionicons name="checkmark" size={18} color={colors.accentStrong} /></View>
              <Text style={[styles.name, styles.copy]}>{item.title}</Text>
              <Text style={styles.caption}>+{item.points} pontos</Text>
            </View>)}
          </View>
        </View> : null}
      </>}
    </BottomSheet> : null}
  </View>;
}

const styles = StyleSheet.create({
  section: { paddingTop: 10, paddingBottom: 16, gap: 6, borderBottomWidth: 1, borderBottomColor: colors.border },
  header: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 8 },
  headerText: { flex: 1, marginLeft: 8, color: colors.ink, fontSize: 17 },
  link: { color: colors.ink, fontSize: 14, fontWeight: '600', textDecorationLine: 'underline' },
  card: { paddingHorizontal: 14, borderRadius: 16, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  preview: { paddingTop: 14 },
  highlight: { backgroundColor: colors.leafTint, borderColor: colors.leafTint },
  summary: { gap: 8 },
  segments: { flexDirection: 'row', gap: 5 },
  segment: { flex: 1, height: 6, borderRadius: 3, backgroundColor: colors.surfaceWarmHigh },
  filled: { backgroundColor: colors.accentStrong },
  row: { minHeight: 60, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', gap: 12 },
  divider: { borderTopWidth: 1, borderTopColor: colors.border },
  tile: { width: 40, height: 40, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surfaceMuted },
  icon: { width: 40, alignItems: 'center' },
  check: { width: 32, height: 32, marginHorizontal: 4, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.leafTint },
  copy: { flex: 1, gap: 3 },
  shrink: { flexShrink: 1 },
  titleLine: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', columnGap: 8 },
  title: { color: colors.ink, fontSize: 22, fontWeight: '800', letterSpacing: -0.3 },
  heading: { color: colors.ink, fontSize: 17, fontWeight: '700' },
  name: { color: colors.ink, fontSize: 15, fontWeight: '600' },
  caption: { color: colors.textSoft, fontSize: 13, lineHeight: 18 },
  track: { height: 6, marginTop: 4, borderRadius: 3, overflow: 'hidden', backgroundColor: colors.surfaceWarmHigh },
  bar: { height: 6, borderRadius: 3, backgroundColor: colors.accentStrong },
  claim: { minHeight: 48, paddingHorizontal: 14, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.ink },
  claimText: { color: colors.onInk, fontSize: 14, fontWeight: '700' },
  group: { gap: 8 },
  done: { paddingVertical: 14, color: colors.text, fontSize: 14, lineHeight: 21 },
  notice: { color: colors.ink, fontSize: 14, lineHeight: 21, fontWeight: '700' },
  error: { color: colors.danger },
  faded: { opacity: 0.7 },
});
