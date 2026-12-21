import React, { useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { useAccount } from './AccountProvider';
import { colors } from '../../theme/tokens';
import { accountPresentation } from './accountPresentation';

export function AccountAvatar({ size = 44 }: { size?: number }) {
  const { session } = useAccount();
  const { photo: photoUrl } = accountPresentation(session?.user);
  const [failedPhoto, setFailedPhoto] = useState<string | null>(null);

  return (
    <View style={[styles.avatar, { width: size, height: size, borderRadius: size / 2 }]}>
      {photoUrl && failedPhoto !== photoUrl ? (
        <Image source={{ uri: photoUrl }} style={{ width: size, height: size }} onError={() => setFailedPhoto(photoUrl)} accessibilityLabel="Foto do perfil" accessibilityIgnoresInvertColors />
      ) : <Ionicons name="person-outline" size={size * 0.48} color={colors.ink} />}
    </View>
  );
}

const styles = StyleSheet.create({
  avatar: { overflow: 'hidden', alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surfaceWarmHigh },
});
