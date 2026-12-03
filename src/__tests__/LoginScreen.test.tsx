import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import LoginScreen, { LOGIN_DRAFT_KEY } from '../screens/LoginScreen';
import type { LoginScreenProps } from '../navigation/types';

jest.mock('../hooks/useLifecycleLogger', () => ({ useLifecycleLogger: jest.fn() }));

const makeProps = () =>
  ({ navigation: { replace: jest.fn(), navigate: jest.fn() }, route: { key: 'Login', name: 'Login' } }) as unknown as LoginScreenProps;

beforeEach(async () => {
  await AsyncStorage.clear();
});

test('updates username correctly', async () => {
  await render(<LoginScreen {...makeProps()} />);
  const input = screen.getByPlaceholderText("Введіть ваше ім'я");
  await fireEvent.changeText(input, 'Іван');
  expect(input.props.value).toBe('Іван');
});

test("показує помилку, якщо ім'я порожнє", async () => {
  await render(<LoginScreen {...makeProps()} />);
  await fireEvent.press(screen.getByTestId('login-button'));
  expect(await screen.findByText("Введіть ваше ім'я", { exact: true })).toBeTruthy();
});

test('після входу показує привітання і переходить на головний екран', async () => {
  const props = makeProps();
  await render(<LoginScreen {...props} />);
  await fireEvent.changeText(screen.getByTestId('username-input'), 'Влад');
  await fireEvent.changeText(screen.getByTestId('pin-input'), '1234');
  await fireEvent.press(screen.getByTestId('login-button'));
  expect(await screen.findByTestId('greeting')).toHaveTextContent('Привіт, Влад!');
  await waitFor(
    () => expect(props.navigation.replace).toHaveBeenCalledWith('Main', { screen: 'Overview', params: { username: 'Влад' } }),
    { timeout: 2000 },
  );
});

test('Лаб 2: введене ім’я відновлюється після перезапуску', async () => {
  await AsyncStorage.setItem(LOGIN_DRAFT_KEY, 'Олена');
  await render(<LoginScreen {...makeProps()} />);
  await waitFor(() => expect(screen.getByTestId('username-input').props.value).toBe('Олена'));
});
