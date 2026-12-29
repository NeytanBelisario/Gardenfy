import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, minTouch } from '../../theme/tokens';
import type { PhotoSource } from '../plant-analysis/photoSelection';

const corners = [{ top: 8, left: 8, borderTopWidth: 2, borderLeftWidth: 2 }, { top: 8, right: 8, borderTopWidth: 2, borderRightWidth: 2 },
  { bottom: 8, left: 8, borderBottomWidth: 2, borderLeftWidth: 2 }, { bottom: 8, right: 8, borderBottomWidth: 2, borderRightWidth: 2 }];

/** Main way of adding a plant: camera or gallery, one tap away. */
export function ScanPlantCard({ disabled, onChoose }: { disabled: boolean; onChoose: (source: PhotoSource) => void }) {
  return (
    <View style={styles.card}>
      <View style={styles.top}>
        <View style={styles.copy}>
          <Text accessibilityRole="header" style={styles.title}>Escaneie sua planta</Text>
          <Text style={styles.text}>Use uma foto para descobrir a espécie e adicionar ao jardim.</Text>
        </View>
        <View accessible={false} importantForAccessibility="no-hide-descendants" style={styles.thumb}>
          <Image source={require('../../../assets/images/gardenfy-welcome.jpg')} style={styles.image} resizeMode="cover" />
          {corners.map((corner, index) => <View key={index} style={[styles.corner, corner]} />)}
        </View>
      </View>
      <View style={styles.actions}>
        <Pressable accessibilityRole="button" accessibilityLabel="Escanear planta com a câmera" disabled={disabled} accessibilityState={{ disabled }} onPress={() => onChoose('camera')}
          style={({ pressed }) => [styles.button, styles.primary, disabled && styles.disabled, pressed && styles.pressed]}>
          <Ionicons name="camera-outline" size={20} color={colors.onInk} /><Text style={[styles.label, styles.primaryLabel]}>Escanear planta</Text>
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel="Escolher foto da galeria" disabled={disabled} accessibilityState={{ disabled }} onPress={() => onChoose('gallery')}
          style={({ pressed }) => [styles.button, disabled && styles.disabled, pressed && styles.pressed]}>
          <Ionicons name="images-outline" size={20} color={colors.ink} /><Text style={styles.label}>Galeria</Text>
        </Pressable>
      </View>
      <Text style={styles.credit}>Identificação por Pl@ntNet · Requer internet</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { padding: 16, gap: 14, borderRadius: 24, backgroundColor: colors.surfaceMuted },
  top: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  copy: { flex: 1, gap: 4 },
  title: { color: colors.ink, fontSize: 21, lineHeight: 27, fontWeight: '700', letterSpacing: -0.4 },
  text: { color: colors.text, fontSize: 14, lineHeight: 20 },
  thumb: { width: 84, height: 84, borderRadius: 18, overflow: 'hidden' },
  image: { width: '100%', height: '100%' },
  corner: { position: 'absolute', width: 16, height: 16, borderColor: colors.onInk, borderRadius: 3 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  button: { flexGrow: 1, minHeight: Math.max(minTouch, 50), flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 10, borderRadius: 14, borderWidth: 1, borderColor: colors.borderStrong, backgroundColor: colors.surface },
  primary: { borderColor: colors.ink, backgroundColor: colors.ink },
  label: { color: colors.ink, fontSize: 15, fontWeight: '700' },
  primaryLabel: { color: colors.onInk },
  credit: { color: colors.text, fontSize: 12, textAlign: 'center' },
  disabled: { opacity: 0.5 },
  pressed: { opacity: 0.75 },
});
