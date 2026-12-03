import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { useUserStore, USERS_KEY } from '../store/useUserStore';
import { savePin, verifyPin } from '../services/secureStorage';

beforeEach(async () => {
  await AsyncStorage.clear();
  useUserStore.setState({ users: [], currentUser: null });
});

test('addUser зберігає історію в AsyncStorage, а токен — у SecureStore', async () => {
  await useUserStore.getState().addUser('Влад');
  expect(JSON.parse((await AsyncStorage.getItem(USERS_KEY))!)).toEqual(['Влад']);
  expect(SecureStore.setItemAsync).toHaveBeenCalledWith('auth_token', expect.stringMatching(/^jwt_mock_token_/));
  // токен НЕ потрапляє в незашифроване сховище
  const all = await AsyncStorage.multiGet(await AsyncStorage.getAllKeys());
  expect(JSON.stringify(all)).not.toContain('jwt_mock_token');
});

test('історія без дублікатів, максимум 5 записів', async () => {
  const { addUser } = useUserStore.getState();
  for (const n of ['A', 'B', 'C', 'D', 'E', 'F', 'B']) await addUser(n);
  expect(useUserStore.getState().users).toEqual(['B', 'F', 'E', 'D', 'C']);
});

test('PIN: валідація формату та перевірка', async () => {
  await expect(savePin('12')).rejects.toThrow('4–6 цифр');
  await savePin('4321');
  await expect(verifyPin('4321')).resolves.toBe(true);
  await expect(verifyPin('0000')).resolves.toBe(false);
});
