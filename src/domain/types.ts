export type CategoryId = 'food' | 'transport' | 'housing' | 'entertainment' | 'health' | 'other';

export interface Expense {
  id: number;
  amount: number; // у гривнях
  category: CategoryId;
  timestamp: number; // мс від epoch
  note: string;
}

export type NewExpense = Omit<Expense, 'id'>;

export type CurrencyCode = 'UAH' | 'USD' | 'EUR';

export interface ExchangeRate {
  code: Exclude<CurrencyCode, 'UAH'>;
  rate: number; // скільки гривень за 1 одиницю валюти
  date: string; // дата курсу НБУ, ДД.ММ.РРРР
}

export interface CategoryTotal {
  category: CategoryId;
  total: number;
}
