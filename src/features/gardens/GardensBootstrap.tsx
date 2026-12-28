import React, { useEffect, useState, type ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { activateGardenWorkspace, gardenWorkspaceMatches, useGardensState } from './store';
import { useAccount } from '../account/AccountProvider';
import { colors } from '../../theme/tokens';

export function GardensBootstrap({ children }: { children: ReactNode }) {
  const { session, loading } = useAccount();
  const owner = session?.user.id ?? null;
  const { status } = useGardensState();
  const [opened, setOpened] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [error, setError] = useState<string>();
  const ready = !loading && gardenWorkspaceMatches(owner) && status === 'ready';
  useEffect(() => {
    if (loading) return;
    let current = true;
    void activateGardenWorkspace(owner).then(() => { if (current) setOpened(true); }).catch(() => {
      if (current) setError('Não foi possível carregar os jardins desta sessão. Seus dados foram preservados.');
    });
    return () => { current = false; };
  }, [owner, loading, attempt]);
  return (
    <View style={styles.container}>
      {opened ? <View style={styles.container} accessible={false} importantForAccessibility={ready ? 'auto' : 'no-hide-descendants'} accessibilityElementsHidden={!ready}>
        {children}
      </View> : null}
      {!ready ? <View style={styles.screen}>
      {!error ? (
        <>
          <ActivityIndicator size="large" color={colors.ink} />
          <Text style={styles.title}>Carregando seus jardins...</Text>
        </>
      ) : (
        <>
          <Text style={styles.title}>Não foi possível abrir seus jardins</Text>
          <Text accessibilityRole="alert" style={styles.message}>{error}</Text>
          <Pressable accessibilityRole="button" onPress={() => { setError(undefined); setAttempt(count => count + 1); }} style={styles.button}>
            <Text style={styles.buttonText}>Tentar novamente</Text>
          </Pressable>
        </>
      )}
      </View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  screen: { ...StyleSheet.absoluteFillObject, backgroundColor: colors.background, justifyContent: 'center', alignItems: 'center', padding: 28, gap: 20, zIndex: 1 },
  title: { color: colors.ink, fontSize: 20, fontWeight: '700', textAlign: 'center' },
  message: { color: '#5f675d', fontSize: 16, textAlign: 'center' },
  button: { backgroundColor: colors.ink, borderRadius: 14, padding: 16 },
  buttonText: { color: colors.onInk, fontWeight: '700' },
});
