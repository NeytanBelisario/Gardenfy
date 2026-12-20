import React, { useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { useAccount } from './AccountProvider';
import { colors } from '../../theme/tokens';

export function AccountAvatar({ size = 44 }: { size?: number }) {
  const { session } = useAccount();
  const metadata = session?.user.user_metadata;
  const photo = metadata?.avatar_url ?? metadata?.picture;
  const photoUrl = typeof photo === 'string' && photo.startsWith('https://') ? photo : null;
  const [failedPhoto, setFailedPhoto] = useState<string | null>(null);

  return (
    <View style={[styles.avatar, { width: size, height: size, borderRadius: size / 2 }]}>
      {photoUrl && failedPhoto !== photoUrl ? (
        <Image source={{ uri: photoUrl }} style={StyleSheet.absoluteFill} onError={() => setFailedPhoto(photoUrl)} accessibilityIgnoresInvertColors />
      ) : <Ionicons name="person-outline" size={size * 0.48} color={colors.ink} />}
    </View>
  );
}

const styles = StyleSheet.create({
  avatar: { overflow: 'hidden', alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surfaceWarmHigh },
});
