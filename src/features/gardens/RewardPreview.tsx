import React from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { AccountAvatar } from '../account/AccountAvatar';
import { colors } from '../../theme/tokens';
import type { RewardId } from './rewards';

export function RewardPreview({ id }: { id: RewardId }) {
  return (
    <View accessible accessibilityLabel="Prévia da personalização" style={styles.preview}>
      {id === 'terracotta' ? <Image source={require('../../../assets/images/gardenfy-welcome.jpg')} style={styles.terracotta} resizeMode="cover" />
        : id === 'foliage' ? <View style={styles.foliage}><AccountAvatar size={60} /></View>
          : <View style={styles.themes}>
            <View style={styles.theme}><Ionicons name="leaf-outline" size={22} color={colors.accent} /><View style={styles.line} /><View style={styles.shortLine} /></View>
            <View style={[styles.theme, styles.greenhouse]}><Ionicons name="leaf-outline" size={22} color={colors.ink} /><View style={[styles.line, styles.greenLine]} /><View style={[styles.shortLine, styles.greenLine]} /></View>
          </View>}
    </View>
  );
}

const styles = StyleSheet.create({
  preview: { width: 96, height: 108, alignItems: 'center', justifyContent: 'center' },
  terracotta: { width: 96, height: 104, borderRadius: 16, borderWidth: 4, borderColor: colors.terracotta },
  foliage: { borderWidth: 3, borderColor: colors.accentStrong, borderRadius: 40, padding: 5, backgroundColor: colors.leafTint },
  themes: { flexDirection: 'row', gap: 5 },
  theme: { width: 45, height: 82, padding: 5, gap: 6, borderRadius: 10, backgroundColor: colors.background, borderWidth: 1, borderColor: colors.borderStrong },
  greenhouse: { backgroundColor: colors.leafTint, borderLeftWidth: 3, borderColor: colors.greenhouse },
  line: { height: 5, width: '100%', borderRadius: 3, backgroundColor: colors.borderStrong },
  shortLine: { height: 5, width: '65%', borderRadius: 3, backgroundColor: colors.borderStrong },
  greenLine: { backgroundColor: colors.accent },
});
