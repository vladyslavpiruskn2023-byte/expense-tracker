import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import AddExpenseScreen from '../screens/AddExpenseScreen';
import type { AddExpenseScreenProps } from '../navigation/types';

jest.mock('../hooks/useLifecycleLogger', () => ({ useLifecycleLogger: jest.fn() }));
jest.mock('../db/database', () => ({ getExpenseById: jest.fn() }));
const mockAdd = jest.fn(async (_e: unknown) => 1);
jest.mock('../hooks/queries', () => ({
  useExpenseMutations: () => ({
    add: { mutateAsync: mockAdd, isPending: false },
    update: { mutateAsync: jest.fn(), isPending: false },
    remove: { mutateAsync: jest.fn(), isPending: false },
  }),
}));

const makeProps = () =>
  ({
    navigation: { goBack: jest.fn(), setOptions: jest.fn() },
    route: { key: 'AddExpense', name: 'AddExpense', params: undefined },
  }) as unknown as AddExpenseScreenProps;

beforeEach(() => mockAdd.mockClear());

test.each([
  ['0', 'Сума має бути більшою за 0'],
  ['-20', 'Сума має бути більшою за 0'],
  ['', 'Введіть суму'],
])('edge: сума "%s" не зберігається', async (value, message) => {
  await render(<AddExpenseScreen {...makeProps()} />);
  await fireEvent.changeText(screen.getByTestId('amount-input'), value);
  await fireEvent.press(screen.getByTestId('save-button'));
  expect(await screen.findByTestId('amount-error')).toHaveTextContent(message);
  expect(mockAdd).not.toHaveBeenCalled();
});

test('без категорії — помилка', async () => {
  await render(<AddExpenseScreen {...makeProps()} />);
  await fireEvent.changeText(screen.getByTestId('amount-input'), '100');
  await fireEvent.press(screen.getByTestId('save-button'));
  expect(await screen.findByTestId('amount-error')).toHaveTextContent('Оберіть категорію');
});

test('валідна витрата зберігається і екран закривається', async () => {
  const props = makeProps();
  await render(<AddExpenseScreen {...props} />);
  await fireEvent.changeText(screen.getByTestId('amount-input'), '249,90');
  await fireEvent.press(screen.getByTestId('chip-food'));
  await fireEvent.changeText(screen.getByTestId('note-input'), 'Сільпо');
  await fireEvent.press(screen.getByTestId('save-button'));
  expect(mockAdd).toHaveBeenCalledWith(expect.objectContaining({ amount: 249.9, category: 'food', note: 'Сільпо' }));
  expect(props.navigation.goBack).toHaveBeenCalled();
});
