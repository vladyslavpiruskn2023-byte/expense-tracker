import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  deleteExpense, getExpensesPage, getExpensesSince, getMonthlyTotalsByCategory,
  insertExpense, updateExpense,
} from '../db/database';
import { getRates } from '../api/ratesRepository';
import { startOfMonth } from '../domain/finance';
import type { Expense, NewExpense } from '../domain/types';

export const PAGE_SIZE = 15;

export const queryKeys = {
  rates: ['rates'] as const,
  expenses: ['expenses'] as const,
  expenseList: (category: string | null, search: string) => ['expenses', 'list', category, search] as const,
  month: ['expenses', 'month'] as const,
  monthTotals: ['expenses', 'monthTotals'] as const,
};

export function useRatesQuery() {
  return useQuery({ queryKey: queryKeys.rates, queryFn: () => getRates() });
}

/** Пагінація через useInfiniteQuery + LIMIT/OFFSET у SQLite. Пошук входить у queryKey. */
export function useExpensesInfinite(category: string | null, search: string) {
  return useInfiniteQuery({
    queryKey: queryKeys.expenseList(category, search),
    queryFn: ({ pageParam }) =>
      getExpensesPage({ category, search, limit: PAGE_SIZE, offset: pageParam }),
    initialPageParam: 0,
    getNextPageParam: (lastPage, allPages) =>
      lastPage.length < PAGE_SIZE ? undefined : allPages.length * PAGE_SIZE,
    networkMode: 'always', // локальна БД доступна без мережі
  });
}

export function useMonthExpenses() {
  return useQuery({
    queryKey: queryKeys.month,
    queryFn: () => getExpensesSince(startOfMonth()),
    networkMode: 'always',
  });
}

export function useMonthTotals() {
  return useQuery({
    queryKey: queryKeys.monthTotals,
    queryFn: () => getMonthlyTotalsByCategory(),
    networkMode: 'always',
  });
}

export function useExpenseMutations() {
  const qc = useQueryClient();
  const invalidate = () => qc.invalidateQueries({ queryKey: queryKeys.expenses });
  return {
    add: useMutation({ mutationFn: (e: NewExpense) => insertExpense(e), onSuccess: invalidate, networkMode: 'always' }),
    update: useMutation({ mutationFn: (e: Expense) => updateExpense(e), onSuccess: invalidate, networkMode: 'always' }),
    remove: useMutation({ mutationFn: (id: number) => deleteExpense(id), onSuccess: invalidate, networkMode: 'always' }),
  };
}
