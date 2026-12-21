import * as WebBrowser from 'expo-web-browser';
import { Platform } from 'react-native';

import { accountClient } from './auth';
import { prepareNativePkce } from './nativePkce';

const nativeReturn = 'gardenfy://account';
export const googleSignInError = 'Não foi possível entrar com Google. Tente novamente.';

export async function completeGoogleSignIn(url: URL) {
  const code = url.searchParams.get('code');
  if (!accountClient || url.searchParams.has('error') || !code) return googleSignInError;

  const { error } = await accountClient.auth.exchangeCodeForSession(code);
  return error ? googleSignInError : '';
}

export async function startGoogleSignIn() {
  if (!accountClient) return googleSignInError;

  const web = Platform.OS === 'web';
  const redirectTo = web ? new URL('/account', window.location.origin).href : nativeReturn;
  const restoreCrypto = prepareNativePkce();
  let authorizationUrl: string;
  try {
    if (!globalThis.crypto?.subtle || !globalThis.crypto?.getRandomValues || typeof TextEncoder === 'undefined') {
      return googleSignInError;
    }
    const { data, error } = await accountClient.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo, skipBrowserRedirect: true, queryParams: { prompt: 'select_account' } },
    });
    if (error || !data.url) return googleSignInError;
    authorizationUrl = data.url;
  } finally {
    restoreCrypto?.();
  }

  if (web) {
    window.location.assign(authorizationUrl);
    return '';
  }

  const result = await WebBrowser.openAuthSessionAsync(authorizationUrl, redirectTo);
  if (result.type !== 'success') return '';

  const callback = new URL(result.url);
  if (callback.protocol !== 'gardenfy:' || callback.hostname !== 'account' || callback.pathname.replace(/\/$/, '')) {
    return googleSignInError;
  }
  return completeGoogleSignIn(callback);
}
