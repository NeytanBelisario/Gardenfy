import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, type AuthError } from '@supabase/supabase-js';
import { Platform } from 'react-native';

import { ENV } from '../../constants/env';

export const accountClient = ENV.supabaseUrl && ENV.supabasePublishableKey
  ? createClient(ENV.supabaseUrl, ENV.supabasePublishableKey, {
    auth: {
      ...(Platform.OS !== 'web' ? { storage: AsyncStorage } : {}),
      detectSessionInUrl: false,
      flowType: 'pkce',
    },
  })
  : null;

export function accountError(error: AuthError) {
  switch (error.code) {
    case 'invalid_credentials': return 'Confira o e-mail e a senha e tente de novo.';
    case 'email_not_confirmed': return 'Confirme seu e-mail antes de entrar.';
    case 'weak_password': return 'Escolha uma senha mais forte.';
    case 'over_email_send_rate_limit':
    case 'over_request_rate_limit': return 'Aguarde um pouco antes de tentar novamente.';
    case 'otp_expired': return 'O código é inválido ou expirou. Solicite outro.';
    default: return 'Não foi possível concluir a operação. Confira sua conexão e tente de novo.';
  }
}
