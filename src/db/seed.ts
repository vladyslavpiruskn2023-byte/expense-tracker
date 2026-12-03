import type { NewExpense, CategoryId } from '../domain/types';

/**
 * Mock-дані витрат, згенеровані AI-асистентом (Лаб 1, AI-завдання).
 * Використовуються для першого запуску та демонстрації пагінації.
 */
const TEMPLATES: { category: CategoryId; note: string; min: number; max: number }[] = [
  { category: 'food', note: 'Сільпо — продукти', min: 250, max: 1200 },
  { category: 'food', note: 'Кава навинос', min: 55, max: 120 },
  { category: 'food', note: "Обід у кав'ярні", min: 180, max: 420 },
  { category: 'transport', note: 'Метро / автобус', min: 8, max: 30 },
  { category: 'transport', note: 'Bolt', min: 120, max: 380 },
  { category: 'transport', note: 'Пальне WOG', min: 600, max: 1800 },
  { category: 'housing', note: 'Комунальні послуги', min: 1500, max: 3200 },
  { category: 'housing', note: 'Інтернет', min: 250, max: 350 },
  { category: 'entertainment', note: 'Кіно', min: 180, max: 400 },
  { category: 'entertainment', note: 'Підписка Netflix', min: 250, max: 250 },
  { category: 'health', note: 'Аптека', min: 90, max: 700 },
  { category: 'other', note: 'Подарунок другу', min: 300, max: 1500 },
];

function rand(seed: number) {
  const x = Math.sin(seed) * 10000;
  return x - Math.floor(x);
}

export function generateMockExpenses(count = 45, now = Date.now()): NewExpense[] {
  const day = 24 * 60 * 60 * 1000;
  const d = new Date(now);
  const monthStart = new Date(d.getFullYear(), d.getMonth(), 1).getTime();
  return Array.from({ length: count }, (_, i) => {
    const t = TEMPLATES[Math.floor(rand(i + 1) * TEMPLATES.length)];
    const amount = Math.round((t.min + rand(i + 100) * (t.max - t.min)) * 100) / 100;
    return {
      amount,
      category: t.category,
      note: t.note,
      // ~40% витрат — у поточному місяці (від його початку до now), решта — за попередні 40 днів
      timestamp:
        i % 5 < 2
          ? monthStart + Math.floor(rand(i + 200) * Math.max(now - monthStart, 1))
          : now - Math.floor(rand(i + 200) * 40 * day) - i * 1000,
    };
  });
}
