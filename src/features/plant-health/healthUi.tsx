import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../theme/tokens';

/** Time since the last analysis. Full means it is time to scan again. */
export function HealthBar({ progress }: { progress: number }) {
  return <View accessible={false} style={styles.track}>
    <View style={[styles.fill, { width: `${progress * 100}%` }, progress >= 1 && styles.fillDue]} />
  </View>;
}

export function ScanButton({ label, onPress, size = 48, disabled }: { label: string; onPress: () => void; size?: 48 | 52; disabled?: boolean }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: !!disabled }} disabled={disabled} onPress={onPress}
    style={({ pressed }) => [styles.scan, { width: size, height: size }, (pressed || disabled) && styles.pressed]}>
    <Ionicons name="scan-outline" size={24} color={colors.onInk} />
  </Pressable>;
}

/** Purple is reserved for this badge. */
export function AiBadge() {
  return <Text style={styles.badge}>Estimativa da IA</Text>;
}

const styles = StyleSheet.create({
  track: { height: 6, borderRadius: 3, overflow: 'hidden', backgroundColor: colors.borderStrong },
  fill: { height: 6, borderRadius: 3, backgroundColor: colors.accent },
  fillDue: { backgroundColor: colors.sun },
  scan: { borderRadius: 26, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.ink },
  badge: { alignSelf: 'flex-start', overflow: 'hidden', color: colors.ai, backgroundColor: colors.aiTint, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3, fontSize: 12, fontWeight: '700' },
  pressed: { opacity: 0.7 },
});
