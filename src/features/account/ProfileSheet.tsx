import React, { useState } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { usePathname, useRouter } from 'expo-router';

import { closeProfileSheet, useShellUi } from '../../components/shell/shellUiStore';
import { showSuccessToast } from '../../components/shell/successToastStore';
import { BottomSheet } from '../../components/ui/BottomSheet';
import { Button } from '../../components/ui/Button';
import { colors } from '../../theme/tokens';
import { useGardensState } from '../gardens/store';
import { RemindersCard } from '../reminders/RemindersCard';
import { AccountAvatar } from './AccountAvatar';
import { AccountDeletion, AccountDetails, AccountForm, AccountNoticeText, accountTitles } from './AccountForms';
import { accountPresentation } from './accountPresentation';
import { useAccount } from './AccountProvider';
import { useAccountFlow } from './useAccountFlow';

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

type SheetView = 'profile' | 'signIn' | 'details' | 'delete';

/** Rendered once in the root layout, so it survives navigation such as the Google return. */
export function ProfileSheetHost() {
  const { profileSheet } = useShellUi();
  return profileSheet ? <ProfileSheet initial={profileSheet === 'account' ? 'signIn' : 'profile'} /> : null;
}

/** Account, preferences and help in one place, opened from the avatar on any screen. */
function ProfileSheet({ initial }: { initial: SheetView }) {
  const router = useRouter();
  const pathname = usePathname();
  const { session, loading } = useAccount();
  const { rewards } = useGardensState();
  const flow = useAccountFlow();
  const [requested, setRequested] = useState<SheetView>(initial);
  const { name } = accountPresentation(session?.user);
  const signingOut = flow.busy === 'form';
  // Signing in ends in the profile, and so does losing the session while managing the account.
  const view: SheetView = requested === 'signIn' ? session && !flow.recovering ? 'profile' : 'signIn'
    : requested !== 'profile' && !session ? 'profile' : requested;

  const show = (next: SheetView) => { flow.changeMode('login'); setRequested(next); };
  const onBack = view === 'profile' ? undefined
    : view === 'delete' ? () => show('details')
    : view === 'signIn' && flow.mode !== 'login' ? () => show('signIn')
    : () => show('profile');
  const close = () => {
    closeProfileSheet();
    if (pathname === '/account') router.replace('/profile');
  };
  const title = view === 'profile' ? 'Perfil e configurações' : view === 'details' ? 'Dados da conta' : view === 'delete' ? 'Excluir conta' : accountTitles[flow.mode];

  return <BottomSheet closeLabel="Fechar perfil e configurações" onClose={close} onBack={onBack}
    header={<Text accessibilityRole="header" style={styles.title}>{title}</Text>}>
    {(dismiss) => view === 'signIn' ? <AccountForm flow={flow} />
      : view === 'details' ? <AccountDetails flow={flow} onDelete={() => show('delete')} />
      : view === 'delete' ? <AccountDeletion flow={flow} onCancel={() => show('details')} /> : <>
      <View style={styles.identity}>
        <View style={rewards.redeemed.includes('foliage') && styles.foliageFrame}><AccountAvatar size={60} /></View>
        <View style={styles.copy}>
          <Text style={styles.name} numberOfLines={2}>{loading ? 'Carregando conta…' : session ? name : 'Você está sem conta'}</Text>
          {!loading ? <Text style={styles.caption} numberOfLines={2}>{session ? session.user.email ?? 'Conta conectada' : 'A conta é opcional.'}</Text> : null}
        </View>
      </View>
      {!loading && !session ? <Button label="Entrar ou criar conta" onPress={() => show('signIn')} /> : null}
      <AccountNoticeText flow={flow} />
      {session ? <View style={styles.firstRow}><Row icon="person-outline" label="Dados da conta" onPress={() => show('details')} /></View> : null}

      <View>
        <Text accessibilityRole="header" style={styles.heading}>Preferências</Text>
        <RemindersCard inline />
        <Row icon="shield-checkmark-outline" label="Dados e privacidade" onPress={() => dismiss(() => { if (pathname !== '/privacy') router.push('/privacy'); })} />
        <Row icon="help-circle-outline" label="Ajuda e suporte" external onPress={() => dismiss(openHelp)} />
        {session ? <Pressable accessibilityRole="button" accessibilityState={{ disabled: signingOut, busy: signingOut }} disabled={signingOut}
          onPress={() => { setRequested('profile'); void flow.signOut(); }} style={({ pressed }) => [styles.row, styles.lastRow, (pressed || signingOut) && styles.pressed]}>
          <Ionicons name="log-out-outline" size={24} color={colors.danger} />
          <Text style={[styles.rowText, styles.danger]}>{signingOut ? 'Saindo…' : 'Sair da conta'}</Text>
        </Pressable> : null}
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
