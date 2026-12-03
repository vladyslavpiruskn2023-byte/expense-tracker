import {
  aggregateByCategory, budgetStatus, calcBalance, convertFromUah, formatMoney, isInCurrentMonth,
  parseAmount, roundMoney, totalSpent,
} from '../domain/finance';
import type { ExchangeRate } from '../domain/types';

const rates: ExchangeRate[] = [
  { code: 'USD', rate: 41.5, date: '01.12.2026' },
  { code: 'EUR', rate: 48.2, date: '01.12.2026' },
];

describe('parseAmount — валідація суми', () => {
  test('приймає ціле число', () => expect(parseAmount('150')).toEqual({ ok: true, value: 150 }));
  test('приймає кому як десятковий роздільник', () => expect(parseAmount('12,5')).toEqual({ ok: true, value: 12.5 }));
  test('ігнорує пробіли', () => expect(parseAmount(' 1 200.75 ')).toEqual({ ok: true, value: 1200.75 }));
  test('edge: порожній рядок', () => expect(parseAmount('   ').ok).toBe(false));
  test('edge: нуль відхиляється', () => expect(parseAmount('0')).toEqual({ ok: false, error: 'Сума має бути більшою за 0' }));
  test("edge: від'ємна сума відхиляється", () => expect(parseAmount('-50')).toEqual({ ok: false, error: 'Сума має бути більшою за 0' }));
  test('edge: більше двох знаків після коми', () => expect(parseAmount('10.999').ok).toBe(false));
  test('edge: текст замість числа', () => expect(parseAmount('abc').ok).toBe(false));
  test('edge: подвійна крапка', () => expect(parseAmount('1.2.3').ok).toBe(false));
  test('edge: сума понад ліміт', () => expect(parseAmount('1000001').ok).toBe(false));
});

describe('підрахунок балансу', () => {
  test('сума витрат з округленням до копійок (0.1 + 0.2)', () => {
    expect(totalSpent([{ amount: 0.1 }, { amount: 0.2 }])).toBe(0.3);
  });
  test('залишок = бюджет − витрати', () => {
    expect(calcBalance(10000, [{ amount: 2500 }, { amount: 499.99 }])).toBe(7000.01);
  });
  test('перевитрата дає від’ємний залишок', () => {
    expect(calcBalance(1000, [{ amount: 1200 }])).toBe(-200);
  });
  test('порожній список — увесь бюджет', () => expect(calcBalance(5000, [])).toBe(5000));
  test('roundMoney коректно округлює 1.005', () => expect(roundMoney(1.005)).toBe(1.01));
});

describe('конвертація валют', () => {
  test('UAH → USD за курсом НБУ', () => expect(convertFromUah(4150, 'USD', rates)).toBe(100));
  test('UAH → EUR', () => expect(convertFromUah(964, 'EUR', rates)).toBe(20));
  test('UAH → UAH без змін', () => expect(convertFromUah(123.456, 'UAH', rates)).toBe(123.46));
  test('edge: нульовий курс повертає null, а не Infinity', () => {
    expect(convertFromUah(100, 'USD', [{ code: 'USD', rate: 0, date: '' }])).toBeNull();
  });
  test("edge: від'ємний або NaN курс", () => {
    expect(convertFromUah(100, 'USD', [{ code: 'USD', rate: -3, date: '' }])).toBeNull();
    expect(convertFromUah(100, 'EUR', [{ code: 'EUR', rate: NaN, date: '' }])).toBeNull();
  });
  test('edge: курсу немає (офлайн без кешу)', () => expect(convertFromUah(100, 'USD', [])).toBeNull());
});

describe('валідація ліміту бюджету', () => {
  test('ok до 80%', () => expect(budgetStatus(1000, 799)).toBe('ok'));
  test('warning від 80%', () => expect(budgetStatus(1000, 800)).toBe('warning'));
  test('рівно 100% — ще warning', () => expect(budgetStatus(1000, 1000)).toBe('warning'));
  test('exceeded понад 100%', () => expect(budgetStatus(1000, 1000.01)).toBe('exceeded'));
  test('edge: бюджет 0 або від’ємний — no-budget', () => {
    expect(budgetStatus(0, 10)).toBe('no-budget');
    expect(budgetStatus(-5, 10)).toBe('no-budget');
  });
});

describe('агрегація та форматування', () => {
  test('групує за категоріями й сортує за спаданням', () => {
    expect(
      aggregateByCategory([
        { amount: 100, category: 'food' },
        { amount: 50, category: 'transport' },
        { amount: 25.5, category: 'food' },
      ]),
    ).toEqual([
      { category: 'food', total: 125.5 },
      { category: 'transport', total: 50 },
    ]);
  });
  test('formatMoney з розділювачем тисяч', () => expect(formatMoney(12345.6)).toBe('12 345.60 ₴'));
  test('formatMoney для від’ємних', () => expect(formatMoney(-200, 'USD')).toBe('−200.00 $'));
  test('isInCurrentMonth', () => {
    const now = new Date(2026, 11, 15);
    expect(isInCurrentMonth(new Date(2026, 11, 1).getTime(), now)).toBe(true);
    expect(isInCurrentMonth(new Date(2026, 10, 30, 23, 59).getTime(), now)).toBe(false);
  });
});
