import React, { useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, minTouch } from '../../theme/tokens';
import type { PhotoSource } from '../plant-analysis/photoSelection';
import { chooseCoverPhoto } from './coverPhoto';
import { gardenToneOptions, type GardenIconName, type GardenTone } from './iconNames';
import { GardenIdentityIcon, gardenIconLabels, gardenIconOptions, gardenToneColors, gardenTones } from './icons';

export type CoverMode = 'auto' | 'photo' | 'icon';
export type Appearance = { cover: CoverMode; icon: GardenIconName; tone?: GardenTone; photoUri?: string };

const covers: { mode: CoverMode; label: string; hint: string; icon: 'sparkles-outline' | 'image-outline' | 'leaf-outline' }[] = [
  { mode: 'auto', label: 'Automática', hint: 'Foto de uma planta ou, sem foto, o ícone.', icon: 'sparkles-outline' },
  { mode: 'photo', label: 'Foto', hint: 'Uma foto sua do jardim.', icon: 'image-outline' },
  { mode: 'icon', label: 'Ícone', hint: 'Sempre o ícone, com a cor escolhida.', icon: 'leaf-outline' },
];

/** Cover, icon and colour. Changes stay in the draft until the garden is saved. */
export function GardenAppearance({ value, hasSavedPhoto, onChange }: {
  value: Appearance;
  hasSavedPhoto: boolean;
  onChange: (change: Partial<Appearance>) => void;
}) {
  const [picking, setPicking] = useState(false);
  const pickingRef = useRef(false);
  const [error, setError] = useState<string | null>(null);
  const hasPhoto = hasSavedPhoto || !!value.photoUri;
  const tone = gardenToneColors(value.tone);

  const choose = async (source: PhotoSource) => {
    if (pickingRef.current) return;
    pickingRef.current = true; setPicking(true); setError(null);
    try {
      const photoUri = await chooseCoverPhoto(source);
      if (photoUri) onChange({ photoUri, cover: 'photo' });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Não foi possível usar esta foto.');
    } finally { pickingRef.current = false; setPicking(false); }
  };

  return <>
    <View style={styles.section}>
      <Text accessibilityRole="header" style={styles.label}>Capa</Text>
      {covers.map((option) => {
        const selected = value.cover === option.mode;
        return <React.Fragment key={option.mode}><Pressable accessibilityRole="radio" accessibilityLabel={option.label + '. ' + option.hint} accessibilityState={{ checked: selected }}
          onPress={() => onChange({ cover: option.mode })} style={[styles.option, selected && styles.selected]}>
          <Ionicons name={option.icon} size={22} color={colors.accent} />
          <View style={styles.copy}><Text style={styles.optionLabel}>{option.label}</Text><Text style={styles.hint}>{option.hint}</Text></View>
          {selected ? <Ionicons name="checkmark-circle" size={22} color={colors.ink} /> : null}
        </Pressable>
        {option.mode === 'photo' && selected ? <View style={styles.sources}>
          {(['gallery', 'camera'] as const).map((source) => <Pressable key={source} accessibilityRole="button" disabled={picking} accessibilityState={{ disabled: picking }}
            onPress={() => { void choose(source); }} style={[styles.source, picking && styles.disabled]}>
            <Ionicons name={source === 'camera' ? 'camera-outline' : 'images-outline'} size={20} color={colors.ink} />
            <Text style={styles.sourceText}>{source === 'camera' ? 'Tirar foto' : hasPhoto ? 'Trocar foto' : 'Escolher foto'}</Text>
          </Pressable>)}
          {picking ? <ActivityIndicator accessibilityLabel="Preparando foto" color={colors.accent} /> : null}
        </View> : null}</React.Fragment>;
      })}
      {hasSavedPhoto && value.cover !== 'photo' ? <Text style={styles.hint}>Ao salvar, a foto atual sai do jardim.</Text> : null}
      {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
    </View>

    <View style={styles.section}>
      <Text accessibilityRole="header" style={styles.label}>Ícone</Text>
      <View style={styles.grid}>
        {gardenIconOptions.map((icon) => {
          const selected = value.icon === icon;
          return <View key={icon} style={styles.cell}>
            <Pressable accessibilityRole="radio" accessibilityLabel={gardenIconLabels[icon]} accessibilityState={{ checked: selected }}
              onPress={() => onChange({ icon })} style={[styles.icon, { backgroundColor: tone.background }, selected && styles.iconSelected]}>
              <GardenIdentityIcon icon={icon} size={28} color={tone.icon} />
            </Pressable>
          </View>;
        })}
      </View>
    </View>

    <View style={styles.section}>
      <Text accessibilityRole="header" style={styles.label}>Cor do ícone</Text>
      <View style={styles.tones}>
        {gardenToneOptions.map((option) => {
          const selected = value.tone === option;
          return <Pressable key={option} accessibilityRole="radio" accessibilityLabel={gardenTones[option].label} accessibilityState={{ checked: selected }}
            onPress={() => onChange({ tone: selected ? undefined : option })}
            style={[styles.tone, { backgroundColor: gardenTones[option].background }, selected && styles.iconSelected]}>
            {selected ? <Ionicons name="checkmark" size={20} color={colors.ink} /> : <View style={[styles.dot, { backgroundColor: gardenTones[option].icon }]} />}
          </Pressable>;
        })}
      </View>
    </View>
  </>;
}

const styles = StyleSheet.create({
  section: { gap: 10 },
  label: { color: colors.ink, fontSize: 15, fontWeight: '700' },
  option: { minHeight: minTouch, flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 16, borderWidth: 2, borderColor: colors.border, backgroundColor: colors.surface },
  selected: { borderColor: colors.ink },
  copy: { flex: 1, gap: 2 },
  optionLabel: { color: colors.ink, fontSize: 15, fontWeight: '600' },
  hint: { color: colors.text, fontSize: 13, lineHeight: 19 },
  sources: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10 },
  source: { flexGrow: 1, minHeight: minTouch, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 12, borderRadius: 14, backgroundColor: colors.surfaceMuted },
  sourceText: { color: colors.ink, fontSize: 14, fontWeight: '600' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', margin: -5 },
  cell: { width: '25%', padding: 5 },
  icon: { height: 60, alignItems: 'center', justifyContent: 'center', borderRadius: 16, borderWidth: 2, borderColor: 'transparent' },
  iconSelected: { borderColor: colors.ink },
  tones: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tone: { width: minTouch, height: minTouch, alignItems: 'center', justifyContent: 'center', borderRadius: 24, borderWidth: 2, borderColor: 'transparent' },
  dot: { width: 14, height: 14, borderRadius: 7 },
  disabled: { opacity: 0.6 },
  error: { color: colors.danger, fontSize: 14 },
});
