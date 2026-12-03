import * as SecureStore from 'expo-secure-store';

/**
 * Конфіденційні дані — лише в зашифрованому сховищі
 * (iOS Keychain / Android Keystore). Ліміт значення ~2048 байт.
 */
const TOKEN_KEY = 'auth_token';
const PIN_KEY = 'finance_pin';

export const saveAuthToken = async (token: string): Promise<void> => {
  await SecureStore.setItemAsync(TOKEN_KEY, token);
};

export const getAuthToken = async (): Promise<string | null> => SecureStore.getItemAsync(TOKEN_KEY);

export const deleteAuthToken = async (): Promise<void> => {
  await SecureStore.deleteItemAsync(TOKEN_KEY);
};

export const savePin = async (pin: string): Promise<void> => {
  if (!/^\d{4,6}$/.test(pin)) throw new Error('PIN має містити 4–6 цифр');
  await SecureStore.setItemAsync(PIN_KEY, pin, {
    keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
  });
};

export const hasPin = async (): Promise<boolean> => (await SecureStore.getItemAsync(PIN_KEY)) !== null;

export const verifyPin = async (pin: string): Promise<boolean> => (await SecureStore.getItemAsync(PIN_KEY)) === pin;

export const deletePin = async (): Promise<void> => {
  await SecureStore.deleteItemAsync(PIN_KEY);
};
