import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import { Platform, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '../components/ui/Button';
import { useAccount } from '../features/account/AccountProvider';
import { accountClient, accountError } from '../features/account/auth';
import { normalizeEmail, validateNewPassword, validateRegistration } from '../features/account/credentials';
import { completeGoogleSignIn, googleSignInError, startGoogleSignIn } from '../features/account/googleSignIn';
import { GardenSyncPanel } from '../features/account/GardenSyncPanel';
import { deleteGardenWorkspace } from '../features/gardens/store';
import { colors } from '../theme/tokens';

type Mode = 'login' | 'register' | 'recover' | 'reset' | 'newPassword';
const labels: Record<Mode, string> = {
  login: 'Entrar', register: 'Criar conta', recover: 'Enviar código',
  reset: 'Validar código', newPassword: 'Salvar nova senha',
};

export default function AccountScreen() {
  const router = useRouter();
  const { action } = useLocalSearchParams<{ action?: string }>();
  const insets = useSafeAreaInsets();
  const { session, loading } = useAccount();
  const [mode, setMode] = useState<Mode>('login');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(() => action === 'delete');
  const running = useRef(false);
  const recoveryUser = useRef<string | null>(null);
  const signedIn = Boolean(session) && mode !== 'reset' && mode !== 'newPassword';
  const googleOnly = session?.user.identities?.some((identity) => identity.provider === 'google')
    && !session.user.identities.some((identity) => identity.provider === 'email');
  const deletionConfirmed = googleOnly ? password.trim() === 'EXCLUIR' : Boolean(password);

  useEffect(() => {
    if (Platform.OS !== 'web' || !accountClient) return;
    const url = new URL(window.location.href);
    if (!url.searchParams.has('code') && !url.searchParams.has('error')) return;

    window.history.replaceState(window.history.state, '', url.pathname);
    running.current = true;
    setBusy(true);
    void completeGoogleSignIn(url).then(setMessage).catch(() => setMessage(googleSignInError)).finally(() => {
      running.current = false;
      setBusy(false);
    });
  }, []);

  async function signInWithGoogle() {
    if (running.current) return;
    running.current = true;
    setBusy(true);
    setMessage('');
    setPassword('');
    try {
      setMessage(await startGoogleSignIn());
    } catch {
      setMessage(googleSignInError);
    } finally {
      running.current = false;
      setBusy(false);
    }
  }

  async function deleteAccount() {
    if (!accountClient || !session?.user.email || !deletionConfirmed || running.current) return;
    const { auth } = accountClient;
    running.current = true;
    setBusy(true);
    setMessage('');
    try {
      if (!googleOnly) {
        const { data, error } = await auth.signInWithPassword({ email: session.user.email, password });
        if (error || data.user?.id !== session.user.id) {
          setMessage(error ? accountError(error) : 'Não foi possível confirmar sua conta.');
          return;
        }
      }
      const result = await accountClient.rpc('delete_own_account', { expected_user_id: session.user.id });
      if (result.error) {
        setMessage('Não foi possível apagar a conta. Tente novamente mais tarde.');
        return;
      }
      const cleanupFailed = await deleteGardenWorkspace(session.user.id).then(() => false, () => true);
      await auth.signOut({ scope: 'local' });
      setConfirmDelete(false);
      changeMode('login');
      setMessage(cleanupFailed
        ? 'Conta e acervo na nuvem apagados. Não foi possível limpar todos os dados desta conta neste aparelho.'
        : 'Conta e jardins sincronizados apagados. Seus jardins de visitante continuam disponíveis.');
    } catch {
      setMessage('Não foi possível confirmar a exclusão. Confira sua conexão antes de tentar novamente.');
    } finally {
      setPassword('');
      running.current = false;
      setBusy(false);
    }
  }

  function changeMode(next: Mode) {
    setPassword('');
    setCode('');
    setMessage('');
    setMode(next);
  }

  async function submit() {
    if (!accountClient || running.current) return;
    const { auth } = accountClient;
    const address = normalizeEmail(email);
    const name = username.trim();
    if (!signedIn && mode !== 'newPassword' && !address) {
      setMessage('Informe um e-mail válido.');
      return;
    }
    const validation = mode === 'register' ? validateRegistration(name, password)
      : mode === 'newPassword' ? validateNewPassword(password) : null;
    if (validation) {
      setMessage(validation);
      return;
    }
    if (!signedIn && mode === 'login' && !password) {
      setMessage('Informe sua senha.');
      return;
    }
    if (mode === 'reset' && !/^\d{6,10}$/.test(code.trim())) {
      setMessage('Informe o código recebido por e-mail.');
      return;
    }

    running.current = true;
    setBusy(true);
    setMessage('');
    try {
      if (signedIn) {
        const { error } = await auth.signOut({ scope: 'local' });
        if (error) setMessage(accountError(error));
        else changeMode('login');
      } else if (mode === 'register' && address) {
        const { data, error } = await auth.signUp({ email: address, password, options: { data: { display_name: name } } });
        if (error) setMessage(accountError(error));
        else {
          changeMode('login');
          if (!data.session) setMessage('Confira seu e-mail para confirmar o cadastro. Depois, volte aqui para entrar.');
        }
      } else if (mode === 'recover' && address) {
        const { error } = await auth.resetPasswordForEmail(address);
        if (error) setMessage(accountError(error));
        else {
          changeMode('reset');
          setMessage('Se o e-mail estiver cadastrado, você receberá um código.');
        }
      } else if (mode === 'reset' && address) {
        const { data, error } = await auth.verifyOtp({ email: address, token: code.trim(), type: 'recovery' });
        if (error) setMessage(accountError(error));
        else if (data.session?.user.id) {
          recoveryUser.current = data.session.user.id;
          changeMode('newPassword');
        } else setMessage('Não foi possível confirmar o código. Solicite outro.');
      } else if (mode === 'newPassword') {
        const { data } = await auth.getSession();
        if (!recoveryUser.current || data.session?.user.id !== recoveryUser.current) {
          recoveryUser.current = null;
          changeMode('recover');
          setMessage('A sessão de recuperação mudou. Solicite outro código para continuar.');
          return;
        }
        const { error } = await auth.updateUser({ password });
        if (error) setMessage(accountError(error));
        else {
          recoveryUser.current = null;
          changeMode('login');
          setMessage('Senha atualizada.');
        }
      } else if (address) {
        const { error } = await auth.signInWithPassword({ email: address, password });
        if (error) setMessage(accountError(error));
        else setPassword('');
      }
    } catch {
      setMessage('Não foi possível concluir a operação. Confira sua conexão e tente de novo.');
    } finally {
      running.current = false;
      setBusy(false);
    }
  }

  const displayName: unknown = session?.user.user_metadata.display_name ?? session?.user.user_metadata.full_name;
  return (
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.content, { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 24 }]}>
      <Text accessibilityRole="header" style={styles.title}>{action === 'delete' ? 'Excluir conta Gardenfy' : 'Sua conta'}</Text>
      {action === 'delete' && !signedIn ? <Text style={styles.text}>Entre na conta que quer excluir.</Text> : null}
      {loading ? <Text style={styles.text}>Carregando sessão…</Text> : !accountClient ? (
        <Text style={styles.text}>O serviço de contas está indisponível neste ambiente. Você pode continuar usando seus jardins.</Text>
      ) : signedIn ? (
        <>
          {typeof displayName === 'string' && <Text style={styles.text}>{displayName}</Text>}
          <Text style={styles.text}>{session?.user.email}</Text>
          {confirmDelete ? <>
            <Text style={styles.text}>A exclusão remove a conta e seus jardins na nuvem e neste aparelho. Seus jardins de visitante ficam separados.</Text>
            <Text style={styles.text}>{googleOnly ? 'Digite EXCLUIR para confirmar.' : 'Digite sua senha para confirmar.'}</Text>
            <TextInput accessibilityLabel={googleOnly ? 'Confirmação de exclusão' : 'Senha atual'} style={styles.input} value={password} onChangeText={setPassword} secureTextEntry={!googleOnly} autoCapitalize={googleOnly ? 'characters' : 'none'} autoComplete={googleOnly ? 'off' : 'current-password'} editable={!busy} />
            <Button label="Apagar minha conta" onPress={deleteAccount} busy={busy} disabled={!deletionConfirmed} />
            <Button label="Cancelar" variant="soft" onPress={() => { setPassword(''); setMessage(''); setConfirmDelete(false); }} disabled={busy} />
          </> : <>
            {session?.user.id ? <GardenSyncPanel key={session.user.id} disabled={busy} /> : null}
            <Button label="Sair da conta" onPress={submit} busy={busy} />
            <Button label="Excluir conta" variant="soft" onPress={() => { setPassword(''); setMessage(''); setConfirmDelete(true); }} disabled={busy} />
          </>}
        </>
      ) : (
        <>
          {mode === 'login' && action !== 'delete' ? <Text style={styles.text}>Ao entrar, seus jardins e fotos serão sincronizados com a conta quando houver conexão.</Text> : null}
          {mode === 'register' && <View style={styles.field}>
            <Text style={styles.text}>Nome de usuário</Text>
            <TextInput accessibilityLabel="Nome de usuário" style={styles.input} value={username} onChangeText={setUsername} maxLength={40} editable={!busy} />
          </View>}
          {mode !== 'newPassword' && <View style={styles.field}>
            <Text style={styles.text}>E-mail</Text>
            <TextInput accessibilityLabel="E-mail" style={styles.input} value={email} onChangeText={setEmail} autoCapitalize="none" autoComplete="email" keyboardType="email-address" editable={!busy && mode !== 'reset'} />
          </View>}
          {(mode === 'login' || mode === 'register' || mode === 'newPassword') && <View style={styles.field}>
            <Text style={styles.text}>{mode === 'newPassword' ? 'Nova senha' : 'Senha'}</Text>
            <TextInput accessibilityLabel={mode === 'newPassword' ? 'Nova senha' : 'Senha'} style={styles.input} value={password} onChangeText={setPassword} secureTextEntry autoCapitalize="none" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} editable={!busy} />
          </View>}
          {mode === 'reset' && <View style={styles.field}>
            <Text style={styles.text}>Código de recuperação</Text>
            <TextInput accessibilityLabel="Código de recuperação" style={styles.input} value={code} onChangeText={setCode} keyboardType="number-pad" autoComplete="one-time-code" maxLength={10} editable={!busy} />
          </View>}
          <Button label={labels[mode]} onPress={submit} busy={busy} />
          {mode === 'login' && <>
            <Button label="Entrar com Google" icon="logo-google" variant="secondary" onPress={signInWithGoogle} disabled={busy} />
            <Button label="Criar conta" variant="secondary" onPress={() => changeMode('register')} disabled={busy} />
            <Button label="Esqueci minha senha" variant="soft" onPress={() => changeMode('recover')} disabled={busy} />
          </>}
          {mode === 'reset' && <Button label="Solicitar outro código" variant="soft" onPress={() => changeMode('recover')} disabled={busy} />}
          {mode !== 'login' && mode !== 'newPassword' && <Button label="Voltar para entrar" variant="soft" onPress={() => changeMode('login')} disabled={busy} />}
        </>
      )}
      {message ? <Text accessibilityLiveRegion="polite" style={styles.text}>{message}</Text> : null}
      <Button label="Voltar ao perfil" variant="soft" onPress={() => router.replace('/profile')} disabled={busy || mode === 'newPassword'} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { width: '100%', maxWidth: 480, alignSelf: 'center', paddingHorizontal: 24, gap: 16 },
  title: { fontSize: 28, fontWeight: '800', color: colors.ink },
  text: { fontSize: 16, color: colors.text },
  field: { gap: 8 },
  input: { minHeight: 50, borderWidth: 1, borderColor: colors.borderStrong, borderRadius: 12, paddingHorizontal: 14, color: colors.ink, backgroundColor: colors.surface, fontSize: 16 },
});
