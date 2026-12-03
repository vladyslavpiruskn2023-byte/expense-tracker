import type { ExchangeRate } from '../domain/types';
import { fetchNbuRates } from './nbuApi';
import { getCachedRates, saveRates } from '../db/database';

export interface RatesResult {
  rates: ExchangeRate[];
  source: 'network' | 'cache';
  fetchedAt: number | null;
}

export interface RatesDeps {
  fetchRemote: () => Promise<ExchangeRate[]>;
  readCache: () => Promise<{ rates: ExchangeRate[]; fetchedAt: number | null }>;
  writeCache: (rates: ExchangeRate[]) => Promise<void>;
}

const defaultDeps: RatesDeps = {
  fetchRemote: fetchNbuRates,
  readCache: getCachedRates,
  writeCache: saveRates,
};

/**
 * Offline-First репозиторій. Єдине джерело правди — локальна таблиця exchange_rates:
 * мережа лише оновлює кеш, а UI завжди отримує дані, прочитані з БД.
 */
export async function getRates(deps: RatesDeps = defaultDeps): Promise<RatesResult> {
  try {
    const fresh = await deps.fetchRemote();
    await deps.writeCache(fresh);
    const cached = await deps.readCache();
    return { rates: cached.rates, source: 'network', fetchedAt: cached.fetchedAt };
  } catch (networkError) {
    const cached = await deps.readCache();
    if (cached.rates.length > 0) {
      return { rates: cached.rates, source: 'cache', fetchedAt: cached.fetchedAt };
    }
    throw networkError instanceof Error
      ? networkError
      : new Error('Немає мережі і немає збережених курсів');
  }
}
