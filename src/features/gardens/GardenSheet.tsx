import React, { useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { closeGardenSheet, useShellUi } from '../../components/shell/shellUiStore';
import { BottomSheet } from '../../components/ui/BottomSheet';
import { colors, minTouch } from '../../theme/tokens';
import { GardenAppearance, type Appearance } from './GardenAppearance';
import { GardenCover } from './GardenCover';
import { GardenReminderRow } from './GardenReminderRow';
import { lightSpotOptions } from './light';
import { createGarden, deleteGarden, updateGarden, useGardensState } from './store';
import type { GardenDetails, GardenEnvironment, PlantLightSpot } from './types';

const environments: { value: GardenEnvironment; label: string; icon: 'home-outline' | 'sunny-outline' }[] = [
  { value: 'indoor', label: 'Interno', icon: 'home-outline' },
  { value: 'outdoor', label: 'Externo', icon: 'sunny-outline' },
];

type Draft = Appearance & { name: string; environment: GardenEnvironment; defaultLightSpot?: PlantLightSpot; remindersMuted: boolean };

function initialDraft(garden?: GardenDetails): Draft {
  return {
    name: garden?.name ?? '',
    environment: garden?.environment ?? 'indoor',
    icon: garden?.icon ?? 'potted-plant',
    tone: garden?.tone,
    cover: garden?.iconCover ? 'icon' : garden?.imageUrl ? 'photo' : 'auto',
    defaultLightSpot: garden?.defaultLightSpot,
    remindersMuted: garden?.remindersMuted ?? false,
  };
}

/** Creates or edits a garden over the current screen. */
function GardenSheet({ original, onClose }: { original?: GardenDetails; onClose: () => void }) {
  const router = useRouter();
  // Kept as it was when the panel opened: the garden leaves the store while the panel is still closing after a deletion.
  const [garden] = useState(original);
  const [draft, setDraft] = useState(() => initialDraft(original));
  const [view, setView] = useState<'form' | 'appearance' | 'delete'>('form');
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  const [error, setError] = useState<string | null>(null);

  const change = (next: Partial<Draft>) => { setDraft((current) => ({ ...current, ...next })); setError(null); };
  const show = (next: typeof view) => { if (!busyRef.current) { setError(null); setView(next); } };
  const run = async (task: () => Promise<void>) => {
    if (busyRef.current) return;
    busyRef.current = true; setBusy(true); setError(null);
    try { await task(); }
    catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Não foi possível salvar. Tente novamente.');
      busyRef.current = false; setBusy(false);
    }
  };

  const keepsPhoto = draft.cover === 'photo';
  const save = (dismiss: (then?: () => void) => void) => run(async () => {
    const input = {
      name: draft.name, environment: draft.environment, icon: draft.icon, tone: draft.tone,
      iconCover: draft.cover === 'icon' || undefined,
      defaultLightSpot: draft.defaultLightSpot,
      remindersMuted: draft.remindersMuted || undefined,
      imageUrl: keepsPhoto ? garden?.imageUrl ?? '' : '',
    };
    const photoUri = keepsPhoto ? draft.photoUri : undefined;
    if (garden) {
      await updateGarden(garden.id, input, photoUri);
      dismiss();
    } else {
      const created = await createGarden(input, photoUri);
      dismiss(() => router.push({ pathname: '/gardens/[id]/plants/add', params: { id: created.id } }));
    }
  });
  const remove = (dismiss: (then?: () => void) => void) => run(async () => {
    if (!garden) return;
    await deleteGarden(garden.id);
    router.replace('/');
    dismiss();
  });

  const preview = {
    icon: draft.icon, tone: draft.tone, iconCover: draft.cover === 'icon',
    imageUrl: keepsPhoto ? draft.photoUri ?? garden?.imageUrl ?? '' : '',
    // "Foto" without a photo yet shows the icon, not a plant.
    plants: draft.cover === 'auto' ? garden?.plants ?? [] : [],
  };
  const name = draft.name.trim();
  const title = view === 'appearance' ? 'Aparência' : view === 'delete' ? 'Excluir jardim' : garden ? 'Editar jardim' : 'Novo jardim';
  const plantCount = garden?.plantCount ?? 0;
  const canSave = !!name && !busy;

  return (
    <BottomSheet closeLabel={garden ? 'Fechar edição do jardim' : 'Fechar novo jardim'} onClose={onClose} bodyKey={view}
      onBack={view === 'form' ? undefined : () => show('form')}
      header={<View style={styles.header}><Text accessibilityRole="header" style={styles.title}>{title}</Text></View>}
      footer={(dismiss) => <>
        {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
        {view === 'appearance' ? <Pressable accessibilityRole="button" onPress={() => show('form')} style={styles.primary}><Text style={styles.primaryText}>Concluir</Text></Pressable>
          : view === 'delete' ? <Pressable accessibilityRole="button" disabled={busy} accessibilityState={{ disabled: busy, busy }} onPress={() => { void remove(dismiss); }} style={[styles.primary, styles.danger, busy && styles.disabled]}>
            <Text style={styles.primaryText}>{busy ? 'Excluindo...' : 'Confirmar exclusão'}</Text>
          </Pressable>
            : <Pressable accessibilityRole="button" disabled={!canSave} accessibilityState={{ disabled: !canSave, busy }} onPress={() => { void save(dismiss); }} style={[styles.primary, !canSave && styles.disabled]}>
              <Text style={styles.primaryText}>{busy ? 'Salvando...' : garden ? 'Salvar alterações' : 'Criar jardim'}</Text>
            </Pressable>}
      </>}>
      {() => view === 'delete' ? <Text style={styles.text}>
        {`Excluir “${garden?.name}”${plantCount ? ` e ${plantCount} ${plantCount === 1 ? 'planta' : 'plantas'}` : ''}? Os históricos de cuidados e as fotos locais também serão removidos.\n\nEsta ação não pode ser desfeita.`}
      </Text> : view === 'appearance' ? <>
        <GardenCover garden={preview} label="Prévia da capa" iconSize={52} style={styles.largeCover} />
        <GardenAppearance value={draft} hasSavedPhoto={!!garden?.imageUrl} onChange={change} />
      </> : <>
        <Pressable accessibilityRole="button" accessibilityLabel="Mudar aparência do jardim" disabled={busy} onPress={() => show('appearance')} style={({ pressed }) => [styles.preview, pressed && styles.pressed]}>
          <GardenCover garden={preview} label="Prévia da capa" iconSize={34} style={styles.cover} />
          <View style={styles.copy}>
            <Text numberOfLines={2} style={[styles.previewName, !name && styles.placeholder]}>{name || 'Nome do jardim'}</Text>
            <Text style={styles.hint}>{draft.environment === 'indoor' ? 'Jardim interno' : 'Jardim externo'}</Text>
            <View style={styles.editRow}><Ionicons name="pencil" size={14} color={colors.accent} /><Text style={styles.editText}>Mudar aparência</Text></View>
          </View>
        </Pressable>

        <View style={styles.section}>
          <Text style={styles.label}>Nome</Text>
          <TextInput accessibilityLabel="Nome do jardim" placeholder="Ex.: Varanda ensolarada" placeholderTextColor={colors.textSoft} value={draft.name} maxLength={120}
            editable={!busy} returnKeyType="done" onChangeText={(value) => change({ name: value })} style={styles.input} />
        </View>

        <View style={styles.section}>
          <Text style={styles.label}>Ambiente</Text>
          <View style={styles.row}>
            {environments.map((option) => {
              const selected = draft.environment === option.value;
              return <Pressable key={option.value} accessibilityRole="radio" accessibilityLabel={option.label} accessibilityState={{ checked: selected, disabled: busy }} disabled={busy}
                onPress={() => change({ environment: option.value })} style={[styles.choice, styles.choiceRow, selected && styles.selected]}>
                <Ionicons name={option.icon} size={20} color={colors.accent} />
                <Text style={styles.choiceText}>{option.label}</Text>
                {selected ? <Ionicons name="checkmark-circle" size={20} color={colors.ink} /> : null}
              </Pressable>;
            })}
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.label}>Luz padrão <Text style={styles.optional}>(opcional)</Text></Text>
          <View style={styles.row}>
            {lightSpotOptions.map((option) => {
              const selected = draft.defaultLightSpot === option.spot;
              return <Pressable key={option.spot} accessibilityRole="button" accessibilityLabel={option.label + '. ' + option.hint} accessibilityState={{ selected, disabled: busy }} disabled={busy}
                onPress={() => change({ defaultLightSpot: selected ? undefined : option.spot })} style={[styles.choice, selected && styles.selected]}>
                <Ionicons name={option.icon} size={22} color={colors.sun} />
                <Text style={styles.lightText}>{option.label}</Text>
              </Pressable>;
            })}
          </View>
          <Text style={styles.hint}>{draft.defaultLightSpot ? 'Vale para as próximas plantas. Toque de novo para limpar.' : 'Escolha onde as próximas plantas vão ficar.'}</Text>
        </View>

        {garden ? <>
          <GardenReminderRow value={!draft.remindersMuted} disabled={busy} onChange={(value) => change({ remindersMuted: !value })} />
          <Pressable accessibilityRole="button" disabled={busy} onPress={() => show('delete')} style={styles.deleteLink}><Text style={styles.deleteText}>Excluir jardim</Text></Pressable>
        </> : null}
      </>}
    </BottomSheet>
  );
}

export function GardenSheetHost() {
  const { gardenSheet } = useShellUi();
  const { gardens } = useGardensState();
  if (!gardenSheet) return null;
  return <GardenSheet original={gardens.find((garden) => garden.id === gardenSheet.gardenId)} onClose={closeGardenSheet} />;
}

const styles = StyleSheet.create({
  header: { flex: 1, minHeight: 40, justifyContent: 'center' },
  title: { color: colors.ink, fontSize: 22, fontWeight: '700', letterSpacing: -0.4 },
  preview: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 10, borderRadius: 20, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
  cover: { width: 112, height: 80, borderRadius: 14 },
  largeCover: { alignSelf: 'center', width: 210, height: 150, borderRadius: 20 },
  copy: { flex: 1, gap: 2 },
  previewName: { color: colors.ink, fontSize: 17, fontWeight: '600' },
  placeholder: { color: colors.textSoft },
  editRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 },
  editText: { color: colors.accent, fontSize: 13, fontWeight: '700' },
  section: { gap: 8 },
  label: { color: colors.ink, fontSize: 15, fontWeight: '700' },
  optional: { color: colors.textSoft, fontWeight: '400' },
  hint: { color: colors.text, fontSize: 13, lineHeight: 19 },
  text: { color: colors.text, fontSize: 15, lineHeight: 23 },
  input: { minHeight: 52, paddingHorizontal: 16, borderRadius: 16, borderWidth: 1, borderColor: colors.borderStrong, backgroundColor: colors.surface, color: colors.ink, fontSize: 16 },
  row: { flexDirection: 'row', gap: 8 },
  choice: { flex: 1, minHeight: 52, alignItems: 'center', justifyContent: 'center', gap: 4, paddingHorizontal: 6, paddingVertical: 10, borderRadius: 16, borderWidth: 2, borderColor: colors.border, backgroundColor: colors.surface },
  choiceRow: { flexDirection: 'row', gap: 8 },
  selected: { borderColor: colors.ink },
  choiceText: { flexShrink: 1, color: colors.ink, fontSize: 15, fontWeight: '600' },
  lightText: { color: colors.ink, fontSize: 13, fontWeight: '600', textAlign: 'center' },
  primary: { minHeight: 52, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16, borderRadius: 16, backgroundColor: colors.ink },
  primaryText: { color: colors.onInk, fontSize: 16, fontWeight: '600' },
  danger: { backgroundColor: colors.danger },
  disabled: { opacity: 0.5 },
  pressed: { opacity: 0.75 },
  deleteLink: { minHeight: minTouch, alignItems: 'center', justifyContent: 'center' },
  deleteText: { color: colors.danger, fontSize: 15, fontWeight: '600' },
  error: { color: colors.danger, fontSize: 14, lineHeight: 20 },
});
