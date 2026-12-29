import { useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';

import { useAccount } from './AccountProvider';
import { accountClient, accountError } from './auth';
import { normalizeEmail, validateNewPassword, validateRegistration } from './credentials';
import { completeGoogleSignIn, googleSignInError, startGoogleSignIn } from './googleSignIn';

/** `confirm` waits for the sign-up e-mail; `newPassword` retries a save after the code was already accepted. */
export type AccountMode = 'login' | 'register' | 'confirm' | 'recover' | 'reset' | 'newPassword';
export type AccountNotice = { text: string; error: boolean };

const connectionError = 'Não foi possível concluir a operação. Confira sua conexão e tente de novo.';

/** Only a clear "no" stops the recovery: if the lookup is limited or unavailable, the code is requested anyway. */
async function accountMissing(email: string) {
  if (!accountClient) return false;
  try {
    const { data } = await accountClient.functions.invoke<{ exists?: boolean }>('account-exists', { body: { email }, timeout: 8000 });
    return data?.exists === false;
  } catch { return false; }
}

export function useAccountFlow() {
  const { session } = useAccount();
  const [mode, setMode] = useState<AccountMode>('login');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [notice, setNotice] = useState<AccountNotice | null>(null);
  const [busy, setBusy] = useState<'form' | 'google' | null>(null);
  const running = useRef(false);
  const recoveryUser = useRef<string | null>(null);
  const googleOnly = Boolean(session?.user.identities?.some((identity) => identity.provider === 'google'))
    && !session?.user.identities?.some((identity) => identity.provider === 'email');
  const deletionConfirmed = googleOnly ? password.trim() === 'EXCLUIR' : Boolean(password);

  const fail = (text: string) => setNotice(text ? { text, error: true } : null);
  const inform = (text: string) => setNotice({ text, error: false });

  /** Runs one request at a time and always releases the form. */
  async function run(kind: 'form' | 'google', task: () => Promise<void>, failure = connectionError) {
    if (running.current) return;
    running.current = true;
    setBusy(kind);
    setNotice(null);
    try { await task(); } catch { fail(failure); } finally {
      running.current = false;
      setBusy(null);
    }
  }

  // The web flow leaves the page and comes back to /account with the authorization code.
  useEffect(() => {
    if (Platform.OS !== 'web' || !accountClient) return;
    const url = new URL(window.location.href);
    if (url.pathname !== '/account' || (!url.searchParams.has('code') && !url.searchParams.has('error'))) return;
    window.history.replaceState(window.history.state, '', url.pathname);
    running.current = true;
    setBusy('google');
    const showError = (text: string) => { if (text) setNotice({ text, error: true }); };
    void completeGoogleSignIn(url).then(showError, () => showError(googleSignInError)).finally(() => {
      running.current = false;
      setBusy(null);
    });
  }, []);

  function changeMode(next: AccountMode) {
    setPassword('');
    setCode('');
    setNotice(null);
    setMode(next);
  }

  const signInWithGoogle = () => run('google', async () => fail(await startGoogleSignIn()), googleSignInError);

  async function submit() {
    if (!accountClient || running.current) return;
    const { auth } = accountClient;
    const address = normalizeEmail(email);
    const name = username.trim();
    const token = code.trim();
    if (mode !== 'newPassword' && !address) return fail('Informe um e-mail válido.');
    if (mode === 'login' && !password) return fail('Informe sua senha.');
    if (mode === 'reset' && !/^\d{6,10}$/.test(token)) return fail('Informe o código recebido por e-mail.');
    // The password is checked first, so a weak one doesn't spend the recovery code.
    const invalid = mode === 'register' ? validateRegistration(name, password)
      : mode === 'reset' || mode === 'newPassword' ? validateNewPassword(password) : null;
    if (invalid) return fail(invalid);

    const savePassword = async () => {
      const { data } = await auth.getSession();
      if (!recoveryUser.current || data.session?.user.id !== recoveryUser.current) {
        recoveryUser.current = null;
        changeMode('recover');
        return fail('A sessão de recuperação mudou. Solicite outro código para continuar.');
      }
      const { error } = await auth.updateUser({ password });
      if (error) return fail(accountError(error));
      recoveryUser.current = null;
      changeMode('login');
      inform('Senha atualizada.');
    };

    await run('form', async () => {
      if (mode === 'newPassword') return savePassword();
      if (!address) return;
      if (mode === 'register') {
        const { data, error } = await auth.signUp({ email: address, password, options: { data: { display_name: name } } });
        if (error) return fail(accountError(error));
        changeMode(data.session ? 'login' : 'confirm');
      } else if (mode === 'recover') {
        if (await accountMissing(address)) return fail('Não encontramos uma conta com esse e-mail. Confira o endereço ou crie uma conta.');
        const { error } = await auth.resetPasswordForEmail(address);
        if (error) return fail(accountError(error));
        changeMode('reset');
      } else if (mode === 'reset') {
        const { data, error } = await auth.verifyOtp({ email: address, token, type: 'recovery' });
        if (error) return fail(accountError(error));
        if (!data.session) return fail('Não foi possível confirmar o código. Solicite outro.');
        recoveryUser.current = data.session.user.id;
        setMode('newPassword');
        await savePassword();
      } else {
        const { error } = await auth.signInWithPassword({ email: address, password });
        if (error) return fail(accountError(error));
        changeMode('login');
      }
    });
  }

  async function deleteAccount() {
    if (!accountClient || !session?.user.email || !deletionConfirmed) return;
    const client = accountClient;
    const { id, email: address } = session.user;
    await run('form', async () => {
      if (!googleOnly) {
        const { data, error } = await client.auth.signInWithPassword({ email: address!, password });
        if (error || data.user?.id !== id) return fail(error ? accountError(error) : 'Não foi possível confirmar sua conta.');
      }
      const result = await client.rpc('delete_own_account', { expected_user_id: id });
      if (result.error) return fail('Não foi possível apagar a conta. Tente novamente mais tarde.');
      await client.auth.signOut({ scope: 'local' });
      changeMode('login');
      inform('Conta apagada. Seus jardins continuam no aparelho.');
    }, 'Não foi possível confirmar a exclusão. Confira sua conexão antes de tentar novamente.');
  }

  const signOut = () => run('form', async () => {
    if (!accountClient) return;
    const { error } = await accountClient.auth.signOut({ scope: 'local' });
    // The client may end the local session even when the server call fails.
    const { data } = await accountClient.auth.getSession();
    if (error && data.session) fail('Não foi possível sair. Confira sua conexão e tente novamente.');
  }, 'Não foi possível sair. Confira sua conexão e tente novamente.');

  return {
    mode, changeMode, notice, clearNotice: () => setNotice(null), busy,
    username, setUsername, email, setEmail, password, setPassword, code, setCode,
    googleOnly, deletionConfirmed, submit, signInWithGoogle, signOut, deleteAccount,
    /** The recovery code already opens a session, but the password still has to be saved. */
    recovering: mode === 'reset' || mode === 'newPassword',
  };
}

export type AccountFlow = ReturnType<typeof useAccountFlow>;
