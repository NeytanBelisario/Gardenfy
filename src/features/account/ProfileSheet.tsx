import React, { useState } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

import { setProfileSheetOpen } from '../../components/shell/shellUiStore';
import { showSuccessToast } from '../../components/shell/successToastStore';
import { BottomSheet } from '../../components/ui/BottomSheet';
import { Button } from '../../components/ui/Button';
import { colors } from '../../theme/tokens';
import { useGardensState } from '../gardens/store';
import { RemindersCard } from '../reminders/RemindersCard';
import { AccountAvatar } from './AccountAvatar';
import { accountPresentation } from './accountPresentation';
import { useAccount } from './AccountProvider';
import { accountClient } from './auth';

const HELP_URL = 'https://github.com/NeytanBelisario/Gardenfy/issues';

function openHelp() {
  void Linking.openURL(HELP_URL).catch(() => showSuccessToast('Não foi possível abrir a ajuda', 'Tente novamente.', { tone: 'error' }));
}

function Row({ icon, label, external = false, onPress }: { icon: React.ComponentProps<typeof Ionicons>['name']; label: string; external?: boolean; onPress: () => void }) {
  return <Pressable accessibilityRole={external ? 'link' : 'button'} accessibilityLabel={label} onPress={onPress} style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
    <Ionicons name={icon} size={24} color={colors.ink} />
    <Text style={styles.rowText}>{label}</Text>
    <Ionicons name={external ? 'open-outline' : 'chevron-forward'} size={external ? 18 : 20} color={colors.text} />
  </Pressable>;
}

/** Account, preferences and help in one place, opened from the avatar on any screen. */
export function ProfileSheet() {
  const router = useRouter();
  const { session, loading } = useAccount();
  const { rewards } = useGardensState();
  const [signingOut, setSigningOut] = useState(false);
  const [error, setError] = useState(false);
  const { name } = accountPresentation(session?.user);

  const signOut = async () => {
    if (!accountClient || signingOut) return;
    setSigningOut(true); setError(false);
    try {
      const result = await accountClient.auth.signOut({ scope: 'local' });
      if (result.error) throw result.error;
    } catch {
      setError(true);
    } finally {
      setSigningOut(false);
    }
  };

  return <BottomSheet closeLabel="Fechar perfil e configurações" onClose={() => setProfileSheetOpen(false)}
    header={<Text accessibilityRole="header" style={styles.title}>Perfil e configurações</Text>}>
    {(dismiss) => <>
      <View style={styles.identity}>
        <View style={rewards.redeemed.includes('foliage') && styles.foliageFrame}><AccountAvatar size={60} /></View>
        <View style={styles.copy}>
          <Text style={styles.name} numberOfLines={2}>{loading ? 'Carregando conta…' : session ? name : 'Você está sem conta'}</Text>
          {!loading ? <Text style={styles.caption} numberOfLines={2}>{session ? session.user.email ?? 'Conta conectada' : 'A conta é opcional.'}</Text> : null}
        </View>
      </View>
      {!loading && !session ? <Button label="Entrar ou criar conta" onPress={() => dismiss(() => router.push('/account'))} /> : null}
      {session ? <View style={styles.firstRow}><Row icon="person-outline" label="Dados da conta" onPress={() => dismiss(() => router.push('/account'))} /></View> : null}

      <View>
        <Text accessibilityRole="header" style={styles.heading}>Preferências</Text>
        <RemindersCard inline />
        <Row icon="shield-checkmark-outline" label="Dados e privacidade" onPress={() => dismiss(() => router.push('/privacy'))} />
        <Row icon="help-circle-outline" label="Ajuda e suporte" external onPress={() => dismiss(openHelp)} />
        {session ? <Pressable accessibilityRole="button" accessibilityState={{ disabled: signingOut, busy: signingOut }} disabled={signingOut}
          onPress={() => { void signOut(); }} style={({ pressed }) => [styles.row, styles.lastRow, (pressed || signingOut) && styles.pressed]}>
          <Ionicons name="log-out-outline" size={24} color={colors.danger} />
          <Text style={[styles.rowText, styles.danger]}>{signingOut ? 'Saindo…' : 'Sair da conta'}</Text>
        </Pressable> : null}
        {/* The client may end the local session even when the server call fails. */}
        {error && session ? <Text accessibilityRole="alert" style={[styles.caption, styles.danger]}>Não foi possível sair. Confira sua conexão e tente novamente.</Text> : null}
      </View>
      <View style={styles.note}>
        <Ionicons name="phone-portrait-outline" size={18} color={colors.text} />
        <Text style={[styles.caption, styles.copy]}>Seus jardins, fotos e pontos estão salvos neste aparelho.</Text>
      </View>
    </>}
  </BottomSheet>;
}

const styles = StyleSheet.create({
  title: { flex: 1, color: colors.ink, fontSize: 22, fontWeight: '800', letterSpacing: -0.3 },
  identity: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  foliageFrame: { borderWidth: 3, borderColor: colors.accentStrong, borderRadius: 36, padding: 2 },
  copy: { flex: 1, gap: 3 },
  name: { color: colors.ink, fontSize: 18, fontWeight: '700' },
  caption: { color: colors.text, fontSize: 13, lineHeight: 19 },
  heading: { color: colors.ink, fontSize: 19, fontWeight: '700' },
  firstRow: { borderTopWidth: 1, borderTopColor: colors.border },
  row: { minHeight: 60, flexDirection: 'row', alignItems: 'center', gap: 16, borderBottomWidth: 1, borderBottomColor: colors.border, paddingVertical: 12 },
  lastRow: { borderBottomWidth: 0 },
  rowText: { flex: 1, color: colors.ink, fontSize: 17 },
  danger: { color: colors.danger },
  note: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  pressed: { opacity: 0.7 },
});
