import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors } from '../../theme/tokens';

export function GardenSectionTabs<T extends string>({ sections, active, onChange }: {
  sections: readonly { id: T; label: string }[];
  active: T;
  onChange: (id: T) => void;
}) {
  return <View accessibilityRole="tablist" style={styles.bar}>
    {sections.map(({ id, label }) => (
      <Pressable key={id} accessibilityRole="tab" accessibilityState={{ selected: id === active }}
        onPress={() => onChange(id)} style={[styles.tab, id === active && styles.active]}>
        <Text style={[styles.label, id === active && styles.activeLabel]}>{label}</Text>
      </Pressable>
    ))}
  </View>;
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', padding: 4, gap: 4, borderRadius: 16, backgroundColor: colors.surfaceMuted },
  tab: { flex: 1, justifyContent: 'center', minHeight: 44, padding: 6, borderRadius: 12 },
  active: { backgroundColor: colors.ink },
  label: { color: colors.ink, fontSize: 14, fontWeight: '600', textAlign: 'center' },
  activeLabel: { color: colors.onInk },
});
