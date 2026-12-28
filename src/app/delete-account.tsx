import React from 'react';
import { useRouter } from 'expo-router';
import { ScrollView, StyleSheet, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '../components/ui/Button';
import { colors } from '../theme/tokens';

export default function DeleteAccountPage() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  return (
    <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + 24 }]}>
      <Text accessibilityRole="header" style={styles.title}>Excluir conta Gardenfy</Text>
      <Text style={styles.text}>Entre na sua conta e confirme a exclusão. Isso apaga sua conta e a cópia dos jardins associada a ela na nuvem.</Text>
      <Text style={styles.text}>Os jardins salvos somente no aparelho ficam disponíveis localmente. Para apagar esses jardins, use a opção de exclusão de cada jardim no app.</Text>
      <Button label="Continuar para excluir conta" onPress={() => router.push({ pathname: '/account', params: { action: 'delete' } })} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { width: '100%', maxWidth: 480, alignSelf: 'center', paddingHorizontal: 24, paddingBottom: 24, gap: 16 },
  title: { color: colors.ink, fontSize: 28, fontWeight: '800' },
  text: { color: colors.text, fontSize: 16, lineHeight: 24 },
});
