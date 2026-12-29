import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { Button } from '../../components/ui/Button';
import { colors, minTouch, radius } from '../../theme/tokens';
import { AccountAvatar } from './AccountAvatar';
import { accountPresentation } from './accountPresentation';
import { useAccount } from './AccountProvider';
import { accountClient } from './auth';
import type { AccountFlow, AccountMode } from './useAccountFlow';

const submitLabels: Record<Exclude<AccountMode, 'confirm'>, string> = {
  login: 'Entrar', register: 'Criar conta', recover: 'Enviar código', reset: 'Salvar nova senha', newPassword: 'Salvar nova senha',
};

export const accountTitles: Record<AccountMode, string> = {
  login: 'Entrar', register: 'Criar conta', confirm: 'Confirme seu e-mail', recover: 'Recuperar senha', reset: 'Nova senha', newPassword: 'Nova senha',
};

function Field({ label, hint, secret = false, ...input }: TextInputProps & { label: string; hint?: string; secret?: boolean }) {
  const [visible, setVisible] = useState(false);
  const [focused, setFocused] = useState(false);
  return <View style={styles.field}>
    <Text style={styles.label}>{label}</Text>
    <View style={[styles.box, focused && styles.boxFocused, input.editable === false && styles.boxDisabled]}>
      <TextInput accessibilityLabel={label} accessibilityHint={hint} autoCapitalize="none" {...input} secureTextEntry={secret && !visible}
        onFocus={() => setFocused(true)} onBlur={() => setFocused(false)} style={styles.input} />
      {secret ? <Pressable accessibilityRole="button" accessibilityLabel={visible ? 'Ocultar senha' : 'Mostrar senha'} onPress={() => setVisible(!visible)} style={styles.eye}>
        <Ionicons name={visible ? 'eye-off-outline' : 'eye-outline'} size={22} color={colors.text} />
      </Pressable> : null}
    </View>
    {hint ? <Text style={styles.hint}>{hint}</Text> : null}
  </View>;
}

function TextLink({ label, prefix, onPress, disabled, end = false }: { label: string; prefix?: string; onPress: () => void; disabled?: boolean; end?: boolean }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label} disabled={disabled} onPress={onPress} style={({ pressed }) => [styles.link, end && styles.linkEnd, (pressed || disabled) && styles.pressed]}>
    <Text style={styles.linkText}>{prefix ? prefix + ' ' : ''}<Text style={styles.linkStrong}>{label}</Text></Text>
  </Pressable>;
}

export function AccountNoticeText({ flow }: { flow: AccountFlow }) {
  const { notice } = flow;
  if (!notice) return null;
  return <View accessibilityRole={notice.error ? 'alert' : undefined} accessibilityLiveRegion="polite" style={[styles.notice, notice.error && styles.noticeError]}>
    <Ionicons name={notice.error ? 'alert-circle-outline' : 'checkmark-circle-outline'} size={20} color={notice.error ? colors.danger : colors.accentStrong} />
    <Text style={[styles.noticeText, notice.error && styles.danger]}>{notice.text}</Text>
  </View>;
}

/** Sign in, sign up and password recovery, shown inside the profile panel. */
export function AccountForm({ flow }: { flow: AccountFlow }) {
  const { loading } = useAccount();
  const { mode, changeMode } = flow;
  const busy = flow.busy !== null || loading;

  if (!accountClient) return <Text style={styles.text}>O serviço de contas está indisponível neste ambiente. Você pode continuar usando seus jardins.</Text>;

  if (mode === 'confirm') return <>
    <View style={styles.mail}><Ionicons name="mail-outline" size={30} color={colors.ink} /></View>
    <Text style={styles.text}>Enviamos um link para <Text style={styles.strong}>{flow.email.trim()}</Text>. Abra o e-mail, confirme o cadastro e volte aqui para entrar.</Text>
    <Text style={styles.hint}>Não encontrou? Confira também o spam.</Text>
    <Button label="Já confirmei, entrar" onPress={() => changeMode('login')} />
  </>;

  const social = mode === 'login' || mode === 'register';
  return <>
    <Text style={styles.text}>{mode === 'recover' ? 'Informe o e-mail da conta para receber um código.'
      : mode === 'reset' ? 'Se o e-mail estiver cadastrado, você receberá um código. Digite-o com a nova senha.'
      : mode === 'newPassword' ? 'Código confirmado. Falta só salvar a nova senha.'
      : 'A conta é opcional. Seus jardins continuam neste aparelho.'}</Text>

    {social ? <>
      <Button label="Continuar com Google" icon="logo-google" variant="secondary" onPress={() => { void flow.signInWithGoogle(); }} busy={flow.busy === 'google'} disabled={busy} />
      <View style={styles.divider}><View style={styles.line} /><Text style={styles.hint}>ou com e-mail</Text><View style={styles.line} /></View>
    </> : null}

    {mode === 'register' ? <Field label="Nome" value={flow.username} onChangeText={flow.setUsername} autoCapitalize="words" autoComplete="name" maxLength={40} editable={!busy} /> : null}
    {mode !== 'newPassword' ? <Field label="E-mail" value={flow.email} onChangeText={flow.setEmail} autoComplete="email" keyboardType="email-address" autoCorrect={false} editable={!busy && mode !== 'reset'} /> : null}
    {mode === 'reset' ? <Field label="Código" value={flow.code} onChangeText={flow.setCode} keyboardType="number-pad" autoComplete="one-time-code" maxLength={10} editable={!busy} /> : null}
    {mode !== 'recover' ? <View>
      <Field label={social ? 'Senha' : 'Nova senha'} secret hint={mode === 'login' ? undefined : 'Mínimo de 8 caracteres.'} value={flow.password} onChangeText={flow.setPassword}
        autoComplete={mode === 'login' ? 'current-password' : 'new-password'} editable={!busy} onSubmitEditing={() => { void flow.submit(); }} />
      {mode === 'login' ? <TextLink end label="Esqueci minha senha" onPress={() => changeMode('recover')} disabled={busy} /> : null}
    </View> : null}

    <AccountNoticeText flow={flow} />
    <Button label={submitLabels[mode]} onPress={() => { void flow.submit(); }} busy={flow.busy === 'form'} disabled={busy} />
    {mode === 'login' ? <TextLink prefix="Ainda não tem conta?" label="Criar conta" onPress={() => changeMode('register')} disabled={busy} /> : null}
    {mode === 'recover' ? <TextLink prefix="Ainda não tem conta?" label="Criar conta" onPress={() => changeMode('register')} disabled={busy} /> : null}
    {mode === 'register' ? <TextLink prefix="Já tem conta?" label="Entrar" onPress={() => changeMode('login')} disabled={busy} /> : null}
    {mode === 'reset' ? <TextLink prefix="Não recebeu?" label="Pedir outro código" onPress={() => changeMode('recover')} disabled={busy} /> : null}
  </>;
}

export function AccountDetails({ flow, onDelete }: { flow: AccountFlow; onDelete: () => void }) {
  const { session } = useAccount();
  if (!session) return null;
  const { name } = accountPresentation(session.user);
  const providers = session.user.identities?.map((identity) => identity.provider) ?? [];
  const access = [providers.includes('google') && 'Google', providers.includes('email') && 'E-mail e senha'].filter(Boolean).join(' · ');
  return <>
    <View style={styles.avatar}><AccountAvatar size={76} /></View>
    <View style={styles.card}>
      {[['Nome', name], ['E-mail', session.user.email], ['Forma de acesso', access]].map(([label, value], index) => value ? <View key={label} style={[styles.detail, index > 0 && styles.detailBorder]}>
        <Text style={styles.hint}>{label}</Text>
        <Text style={styles.detailValue}>{value}</Text>
      </View> : null)}
    </View>
    <AccountNoticeText flow={flow} />
    <Pressable accessibilityRole="button" accessibilityLabel="Excluir conta" onPress={onDelete} style={({ pressed }) => [styles.delete, pressed && styles.pressed]}>
      <Ionicons name="trash-outline" size={20} color={colors.danger} />
      <Text style={styles.deleteText}>Excluir conta</Text>
    </Pressable>
  </>;
}

export function AccountDeletion({ flow, onCancel }: { flow: AccountFlow; onCancel: () => void }) {
  const busy = flow.busy !== null;
  return <>
    <Text style={styles.text}>A exclusão da conta é definitiva. Seus jardins continuam neste aparelho.</Text>
    <Field label={flow.googleOnly ? 'Digite EXCLUIR para confirmar' : 'Digite sua senha para confirmar'} secret={!flow.googleOnly} value={flow.password} onChangeText={flow.setPassword}
      autoCapitalize={flow.googleOnly ? 'characters' : 'none'} autoComplete={flow.googleOnly ? 'off' : 'current-password'} editable={!busy} />
    <AccountNoticeText flow={flow} />
    <Button label="Excluir minha conta" onPress={() => { void flow.deleteAccount(); }} busy={busy} disabled={!flow.deletionConfirmed} style={styles.deleteButton} />
    <Button label="Cancelar" variant="soft" onPress={onCancel} disabled={busy} />
  </>;
}

const styles = StyleSheet.create({
  text: { color: colors.text, fontSize: 15, lineHeight: 22 },
  strong: { color: colors.ink, fontWeight: '700' },
  hint: { color: colors.text, fontSize: 13, lineHeight: 19 },
  danger: { color: colors.danger },
  field: { gap: 6 },
  label: { color: colors.ink, fontSize: 14, fontWeight: '700' },
  box: { minHeight: 52, flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: colors.borderStrong, borderRadius: radius.md, backgroundColor: colors.surface, overflow: 'hidden' },
  boxFocused: { borderColor: colors.ink },
  boxDisabled: { backgroundColor: colors.surfaceSoft },
  input: { flex: 1, minWidth: 0, minHeight: 50, paddingHorizontal: 16, color: colors.ink, fontSize: 16, outlineWidth: 0 },
  eye: { width: minTouch, height: minTouch, alignItems: 'center', justifyContent: 'center' },
  link: { minHeight: minTouch, justifyContent: 'center', alignSelf: 'center' },
  linkEnd: { alignSelf: 'flex-end' },
  linkText: { color: colors.text, fontSize: 14 },
  linkStrong: { color: colors.ink, fontWeight: '700', textDecorationLine: 'underline' },
  divider: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  line: { flex: 1, height: 1, backgroundColor: colors.border },
  notice: { flexDirection: 'row', gap: 10, padding: 12, borderRadius: radius.sm, backgroundColor: colors.leafTint },
  noticeError: { backgroundColor: colors.dangerTint },
  noticeText: { flex: 1, color: colors.ink, fontSize: 14, lineHeight: 20 },
  mail: { width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.leafTint },
  avatar: { alignItems: 'center' },
  card: { borderWidth: 1, borderColor: colors.border, borderRadius: radius.lg, backgroundColor: colors.surface, paddingHorizontal: 16 },
  detail: { paddingVertical: 12, gap: 2 },
  detailBorder: { borderTopWidth: 1, borderTopColor: colors.border },
  detailValue: { color: colors.ink, fontSize: 16, fontWeight: '600' },
  delete: { minHeight: minTouch, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  deleteText: { color: colors.danger, fontSize: 15, fontWeight: '700' },
  deleteButton: { backgroundColor: colors.danger },
  pressed: { opacity: 0.6 },
});
