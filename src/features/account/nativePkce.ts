import { CryptoDigestAlgorithm, digest, getRandomValues } from 'expo-crypto';
import { Platform } from 'react-native';

// Supabase uses Web Crypto to build the PKCE verifier and its SHA-256 challenge.
// Hermes may lack one or both methods. Preserve any implementation it provides.
export function prepareNativePkce() {
  if (Platform.OS === 'web') return;

  const hadCrypto = Boolean(globalThis.crypto);
  if (!globalThis.crypto) {
    Object.defineProperty(globalThis, 'crypto', { value: {}, configurable: true });
  }
  const addedRandomValues = !globalThis.crypto.getRandomValues;
  if (addedRandomValues) {
    Object.defineProperty(globalThis.crypto, 'getRandomValues', { value: getRandomValues, configurable: true });
  }
  const addedSubtle = !globalThis.crypto.subtle;
  if (addedSubtle) {
    Object.defineProperty(globalThis.crypto, 'subtle', {
      value: {
        digest(algorithm: string, data: BufferSource) {
          if (algorithm !== 'SHA-256') return Promise.reject(new Error('Unsupported digest algorithm'));
          return digest(CryptoDigestAlgorithm.SHA256, data);
        },
      },
      configurable: true,
    });
  }
  return () => {
    if (!hadCrypto) Reflect.deleteProperty(globalThis, 'crypto');
    else {
      if (addedRandomValues) Reflect.deleteProperty(globalThis.crypto, 'getRandomValues');
      if (addedSubtle) Reflect.deleteProperty(globalThis.crypto, 'subtle');
    }
  };
}
