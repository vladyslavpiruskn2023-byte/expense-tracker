import axios from 'axios';
import { fetchNbuRates, mapNbuRates } from '../api/nbuApi';
import { getRates, type RatesDeps } from '../api/ratesRepository';
import type { ExchangeRate } from '../domain/types';

jest.mock('axios');
jest.mock('../db/database', () => ({ getCachedRates: jest.fn(), saveRates: jest.fn() }));
const mockedAxios = axios as jest.Mocked<typeof axios>;

const dto = [
  { r030: 840, txt: 'Долар США', rate: 41.5, cc: 'USD', exchangedate: '01.12.2026' },
  { r030: 978, txt: 'Євро', rate: 48.2, cc: 'EUR', exchangedate: '01.12.2026' },
  { r030: 985, txt: 'Злотий', rate: 11.3, cc: 'PLN', exchangedate: '01.12.2026' },
];

describe('NBU API', () => {
  test('mapNbuRates залишає тільки USD/EUR', () => {
    expect(mapNbuRates(dto)).toEqual([
      { code: 'USD', rate: 41.5, date: '01.12.2026' },
      { code: 'EUR', rate: 48.2, date: '01.12.2026' },
    ]);
  });
  test('edge: нульовий курс від API відкидається', () => {
    expect(mapNbuRates([{ ...dto[0], rate: 0 }])).toEqual([]);
  });
  test('fetchNbuRates викликає bank.gov.ua і мапить відповідь', async () => {
    mockedAxios.get.mockResolvedValueOnce({ data: dto });
    await expect(fetchNbuRates()).resolves.toHaveLength(2);
    expect(mockedAxios.get).toHaveBeenCalledWith(expect.stringContaining('bank.gov.ua'), expect.anything());
  });
  test('edge: порожня відповідь → помилка', async () => {
    mockedAxios.get.mockResolvedValueOnce({ data: [] });
    await expect(fetchNbuRates()).rejects.toThrow('НБУ не повернув курси');
  });
});

function makeDeps(remote: () => Promise<ExchangeRate[]>, initialCache: ExchangeRate[] = []) {
  let cache = initialCache;
  let fetchedAt: number | null = initialCache.length ? 1000 : null;
  const deps: RatesDeps = {
    fetchRemote: jest.fn(remote),
    readCache: jest.fn(async () => ({ rates: cache, fetchedAt })),
    writeCache: jest.fn(async (r) => {
      cache = r;
      fetchedAt = 2000;
    }),
  };
  return deps;
}

describe('Offline-First репозиторій курсів', () => {
  const fresh: ExchangeRate[] = [{ code: 'USD', rate: 41.5, date: '01.12.2026' }];
  const old: ExchangeRate[] = [{ code: 'USD', rate: 40.9, date: '28.11.2026' }];

  test('онлайн: зберігає в кеш і віддає дані з БД (Single Source of Truth)', async () => {
    const deps = makeDeps(async () => fresh, old);
    const res = await getRates(deps);
    expect(deps.writeCache).toHaveBeenCalledWith(fresh);
    expect(res).toEqual({ rates: fresh, source: 'network', fetchedAt: 2000 });
  });
  test('edge: відсутність інтернету → кешовані курси', async () => {
    const deps = makeDeps(async () => {
      throw new Error('Network Error');
    }, old);
    await expect(getRates(deps)).resolves.toEqual({ rates: old, source: 'cache', fetchedAt: 1000 });
    expect(deps.writeCache).not.toHaveBeenCalled();
  });
  test('edge: немає інтернету і немає кешу → помилка', async () => {
    const deps = makeDeps(async () => {
      throw new Error('Network Error');
    });
    await expect(getRates(deps)).rejects.toThrow('Network Error');
  });
});
