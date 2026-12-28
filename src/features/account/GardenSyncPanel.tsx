import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Button } from '../../components/ui/Button';
import { colors } from '../../theme/tokens';
import { useGardenCloudSync } from './GardenCloudSync';

export function GardenSyncPanel({ disabled }: { disabled: boolean }) {
  const { state, resolve } = useGardenCloudSync();
  const [choice, setChoice] = useState<'local' | 'cloud'>();
  const description = state.status === 'synced'
    ? state.updatedAt ? 'Sincronizado em ' + new Date(state.updatedAt).toLocaleString('pt-BR') + '.' : 'Sua conta ainda não tem jardins.'
    : state.status === 'waiting' || state.status === 'syncing' ? 'Sincronizando jardins…' : state.detail;

  return <View style={styles.panel}>
    <Text accessibilityRole="header" style={styles.title}>Sincronização dos jardins</Text>
    <Text style={styles.text}>Seus jardins, cuidados e fotos são salvos automaticamente na conta quando há conexão.</Text>
    <Text accessibilityLiveRegion="polite" style={styles.text}>{description}</Text>
    {state.status === 'conflict' ? choice ? <>
      <Text style={styles.text}>{choice === 'local'
        ? 'A versão deste aparelho vai substituir a versão da conta.'
        : 'A versão da conta vai substituir os jardins deste aparelho.'}</Text>
      <Button label="Confirmar substituição" disabled={disabled} onPress={() => { resolve(choice); setChoice(undefined); }} />
      <Button label="Cancelar" disabled={disabled} variant="soft" onPress={() => setChoice(undefined)} />
    </> : <>
      <Button label="Usar jardins deste aparelho" variant="secondary" disabled={disabled} onPress={() => setChoice('local')} />
      <Button label="Usar jardins da conta" variant="secondary" disabled={disabled} onPress={() => setChoice('cloud')} />
    </> : null}
  </View>;
}

const styles = StyleSheet.create({
  panel: { gap: 12, padding: 16, borderRadius: 16, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  title: { color: colors.ink, fontSize: 18, fontWeight: '700' },
  text: { color: colors.text, fontSize: 14, lineHeight: 20 },
});
