import React, { useRef, useState } from 'react';
import { ActivityIndicator, Animated, Pressable, StyleSheet, Text } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { quickWater } from './quickWater';
import { wateredToday } from './watering';
import type { GardenPlant } from './types';
import { colors } from '../../theme/tokens';
import { usePopOnTrue } from '../../hooks/usePopOnTrue';

/** Round one-tap watering button; shows a check once the plant was watered today. */
export function WaterNowButton({ gardenId, plant, urgent = false, points = 0, showLabel = false }: { gardenId: string; plant: GardenPlant; urgent?: boolean; points?: number; showLabel?: boolean }) {
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  const done = wateredToday(plant);
  const pop = usePopOnTrue(done);
  const foreground = done ? colors.accentStrong : showLabel ? colors.ink : urgent ? colors.onInk : colors.water;
  const press = async () => {
    if (busyRef.current || done) return;
    busyRef.current = true; setBusy(true);
    try { await quickWater(gardenId, plant); } finally { busyRef.current = false; setBusy(false); }
  };
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={done ? plant.name + ' já foi regada hoje' : 'Registrar rega de ' + plant.name + (points ? `, mais ${points} pontos` : '')}
      accessibilityState={{ disabled: done || busy, busy }} disabled={done || busy} onPress={press} hitSlop={6}
      style={({ pressed }) => [styles.button, urgent && !done && styles.urgent, showLabel && styles.labelButton, done && styles.done, pressed && styles.pressed]}>
      {busy ? <ActivityIndicator size="small" color={foreground} />
        : <Animated.View style={{ transform: [{ scale: pop }] }}><Ionicons name={done ? 'checkmark' : 'water'} size={showLabel ? 17 : 22} color={foreground} /></Animated.View>}
      {showLabel ? <Text style={[styles.label, { color: foreground }]}>{done ? 'Regada' : 'Regar'}</Text> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.waterTint },
  urgent: { backgroundColor: colors.water },
  done: { backgroundColor: '#e2f0dc' },
  labelButton: { width: 'auto', minWidth: 76, height: 48, borderRadius: 14, paddingHorizontal: 12, flexDirection: 'row', gap: 6, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.borderStrong },
  label: { fontSize: 14, fontWeight: '600' },
  pressed: { transform: [{ scale: 0.92 }] },
});
