import type { CategoryId, CategoryTotal, CurrencyCode, Expense, ExchangeRate } from './types';

export const MAX_AMOUNT = 1_000_000;

export type AmountValidation =
  | { ok: true; value: number }
  | { ok: false; error: string };

/** Розбирає введену користувачем суму ("12,50", " 100 ") та перевіряє її. */
export function parseAmount(input: string): AmountValidation {
  const normalized = input.trim().replace(/\s/g, '').replace(',', '.');
  if (normalized === '') return { ok: false, error: 'Введіть суму' };
  if (!/^-?\d+(\.\d{0,2})?$/.test(normalized)) {
    return { ok: false, error: 'Сума має бути числом з не більше ніж 2 знаками після коми' };
  }
  const value = Number(normalized);
  if (!Number.isFinite(value)) return { ok: false, error: 'Некоректна сума' };
  if (value <= 0) return { ok: false, error: 'Сума має бути більшою за 0' };
  if (value > MAX_AMOUNT) return { ok: false, error: 'Сума завелика (макс. 1 000 000 ₴)' };
  return { ok: true, value: roundMoney(value) };
}

export function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function totalSpent(expenses: Pick<Expense, 'amount'>[]): number {
  return roundMoney(expenses.reduce((sum, e) => sum + e.amount, 0));
}

/** Залишок = місячний бюджет − витрати. Може бути від'ємним (перевитрата). */
export function calcBalance(budget: number, expenses: Pick<Expense, 'amount'>[]): number {
  return roundMoney(budget - totalSpent(expenses));
}

export function startOfMonth(date = new Date()): number {
  return new Date(date.getFullYear(), date.getMonth(), 1).getTime();
}

export function isInCurrentMonth(timestamp: number, now = new Date()): boolean {
  const start = startOfMonth(now);
  const next = new Date(now.getFullYear(), now.getMonth() + 1, 1).getTime();
  return timestamp >= start && timestamp < next;
}

/** Конвертує суму в гривнях у валюту за курсом НБУ (UAH за 1 одиницю валюти). */
export function convertFromUah(amountUah: number, to: CurrencyCode, rates: ExchangeRate[]): number | null {
  if (to === 'UAH') return roundMoney(amountUah);
  const rate = rates.find((r) => r.code === to)?.rate;
  if (rate === undefined || !Number.isFinite(rate) || rate <= 0) return null;
  return roundMoney(amountUah / rate);
}

export type BudgetStatus = 'ok' | 'warning' | 'exceeded' | 'no-budget';

/** warning — витрачено ≥ 80% бюджету; exceeded — понад 100%. */
export function budgetStatus(budget: number, spent: number, warnRatio = 0.8): BudgetStatus {
  if (!Number.isFinite(budget) || budget <= 0) return 'no-budget';
  if (spent > budget) return 'exceeded';
  if (spent >= budget * warnRatio) return 'warning';
  return 'ok';
}

export function validateBudget(input: string): AmountValidation {
  const parsed = parseAmount(input);
  if (!parsed.ok) return parsed;
  return parsed;
}

/** Агрегація в пам'яті — дзеркало SQL-запиту SUM(amount) GROUP BY category. */
export function aggregateByCategory(expenses: Pick<Expense, 'amount' | 'category'>[]): CategoryTotal[] {
  const map = new Map<CategoryId, number>();
  for (const e of expenses) map.set(e.category, (map.get(e.category) ?? 0) + e.amount);
  return [...map.entries()]
    .map(([category, total]) => ({ category, total: roundMoney(total) }))
    .sort((a, b) => b.total - a.total);
}

export function formatMoney(value: number, currency: CurrencyCode = 'UAH'): string {
  const symbol = currency === 'UAH' ? '₴' : currency === 'USD' ? '$' : '€';
  const sign = value < 0 ? '−' : '';
  const abs = Math.abs(value)
    .toFixed(2)
    .replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return `${sign}${abs} ${symbol}`;
}
