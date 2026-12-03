import type { NavigatorScreenParams, CompositeScreenProps } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { CategoryId } from '../domain/types';

export type TabParamList = {
  Overview: { username?: string } | undefined;
  Analytics: undefined;
  Settings: undefined;
};

export type RootStackParamList = {
  Login: undefined;
  Main: NavigatorScreenParams<TabParamList> | undefined;
  AddExpense: { presetCategory?: CategoryId; expenseId?: number } | undefined;
  /** Аналог Kotlin ExpenseHistoryRoute(val category: String?) */
  ExpenseHistory: { category: CategoryId | null };
  Security: undefined;
};

export type LoginScreenProps = NativeStackScreenProps<RootStackParamList, 'Login'>;
export type AddExpenseScreenProps = NativeStackScreenProps<RootStackParamList, 'AddExpense'>;
export type ExpenseHistoryScreenProps = NativeStackScreenProps<RootStackParamList, 'ExpenseHistory'>;
export type SecurityScreenProps = NativeStackScreenProps<RootStackParamList, 'Security'>;

export type TabScreenProps<T extends keyof TabParamList> = CompositeScreenProps<
  BottomTabScreenProps<TabParamList, T>,
  NativeStackScreenProps<RootStackParamList>
>;

declare global {
  namespace ReactNavigation {
    // eslint-disable-next-line @typescript-eslint/no-empty-object-type
    interface RootParamList extends RootStackParamList {}
  }
}
