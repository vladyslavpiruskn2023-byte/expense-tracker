import * as SQLite from 'expo-sqlite';
import type { CategoryTotal, Expense, ExchangeRate, NewExpense } from '../domain/types';
import { startOfMonth } from '../domain/finance';

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

export function getDb(): Promise<SQLite.SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = (async () => {
      const db = await SQLite.openDatabaseAsync('expenses.db');
      await db.execAsync(`
        PRAGMA journal_mode = WAL;
        CREATE TABLE IF NOT EXISTS expenses (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          amount REAL NOT NULL CHECK (amount > 0),
          category TEXT NOT NULL,
          timestamp INTEGER NOT NULL,
          note TEXT NOT NULL DEFAULT ''
        );
        CREATE INDEX IF NOT EXISTS idx_expenses_timestamp ON expenses(timestamp DESC);
        CREATE TABLE IF NOT EXISTS exchange_rates (
          code TEXT PRIMARY KEY NOT NULL,
          rate REAL NOT NULL,
          date TEXT NOT NULL,
          fetched_at INTEGER NOT NULL
        );
      `);
      return db;
    })();
  }
  return dbPromise;
}

// ---------- CRUD: expenses ----------

export async function insertExpense(e: NewExpense): Promise<number> {
  const db = await getDb();
  const res = await db.runAsync(
    'INSERT INTO expenses (amount, category, timestamp, note) VALUES (?, ?, ?, ?)',
    e.amount, e.category, e.timestamp, e.note,
  );
  return res.lastInsertRowId;
}

export async function getExpenseById(id: number): Promise<Expense | null> {
  const db = await getDb();
  return db.getFirstAsync<Expense>('SELECT * FROM expenses WHERE id = ?', id);
}

export interface ExpensePageParams {
  category?: string | null;
  search?: string;
  limit: number;
  offset: number;
}

/** Читання з фільтрацією та пагінацією (LIMIT/OFFSET) — для useInfiniteQuery. */
export async function getExpensesPage({ category, search, limit, offset }: ExpensePageParams): Promise<Expense[]> {
  const db = await getDb();
  const where: string[] = [];
  const params: (string | number)[] = [];
  if (category) {
    where.push('category = ?');
    params.push(category);
  }
  if (search && search.trim()) {
    where.push('note LIKE ?');
    params.push(`%${search.trim()}%`);
  }
  const sql = `SELECT * FROM expenses ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
    ORDER BY timestamp DESC LIMIT ? OFFSET ?`;
  return db.getAllAsync<Expense>(sql, ...params, limit, offset);
}

export async function getExpensesSince(since: number): Promise<Expense[]> {
  const db = await getDb();
  return db.getAllAsync<Expense>('SELECT * FROM expenses WHERE timestamp >= ? ORDER BY timestamp DESC', since);
}

export async function updateExpense(e: Expense): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    'UPDATE expenses SET amount = ?, category = ?, timestamp = ?, note = ? WHERE id = ?',
    e.amount, e.category, e.timestamp, e.note, e.id,
  );
}

export async function deleteExpense(id: number): Promise<void> {
  const db = await getDb();
  await db.runAsync('DELETE FROM expenses WHERE id = ?', id);
}

/**
 * AI-завдання Лаб 3: агрегація витрат за поточний місяць з групуванням за категоріями.
 * Індекс по timestamp дозволяє SQLite звузити вибірку до діапазону місяця,
 * а GROUP BY рахує суми в одному проході без вивантаження рядків у JS.
 */
export async function getMonthlyTotalsByCategory(now = new Date()): Promise<CategoryTotal[]> {
  const db = await getDb();
  const from = startOfMonth(now);
  const to = new Date(now.getFullYear(), now.getMonth() + 1, 1).getTime();
  return db.getAllAsync<CategoryTotal>(
    `SELECT category, ROUND(SUM(amount), 2) AS total
       FROM expenses
      WHERE timestamp >= ? AND timestamp < ?
      GROUP BY category
      ORDER BY total DESC`,
    from, to,
  );
}

export async function countExpenses(): Promise<number> {
  const db = await getDb();
  const row = await db.getFirstAsync<{ n: number }>('SELECT COUNT(*) AS n FROM expenses');
  return row?.n ?? 0;
}

// ---------- Кеш курсів валют (Offline-First, Single Source of Truth) ----------

export async function saveRates(rates: ExchangeRate[]): Promise<void> {
  const db = await getDb();
  const now = Date.now();
  await db.withTransactionAsync(async () => {
    for (const r of rates) {
      await db.runAsync(
        'INSERT OR REPLACE INTO exchange_rates (code, rate, date, fetched_at) VALUES (?, ?, ?, ?)',
        r.code, r.rate, r.date, now,
      );
    }
  });
}

export async function getCachedRates(): Promise<{ rates: ExchangeRate[]; fetchedAt: number | null }> {
  const db = await getDb();
  const rows = await db.getAllAsync<ExchangeRate & { fetched_at: number }>(
    'SELECT code, rate, date, fetched_at FROM exchange_rates ORDER BY code',
  );
  return {
    rates: rows.map(({ code, rate, date }) => ({ code, rate, date })),
    fetchedAt: rows.length ? Math.max(...rows.map((r) => r.fetched_at)) : null,
  };
}
