import axios from 'axios';
import type { ExchangeRate } from '../domain/types';

export const NBU_URL = 'https://bank.gov.ua/NBUStatService/v1/statdirectory/exchange';

interface NbuRateDto {
  r030: number;
  txt: string;
  rate: number;
  cc: string;
  exchangedate: string;
}

/** Мапінг DTO → доменна модель; невалідні курси (≤0, NaN) відкидаються. */
export function mapNbuRates(dto: NbuRateDto[]): ExchangeRate[] {
  return dto
    .filter((d) => (d.cc === 'USD' || d.cc === 'EUR') && Number.isFinite(d.rate) && d.rate > 0)
    .map((d) => ({ code: d.cc as ExchangeRate['code'], rate: d.rate, date: d.exchangedate }));
}

export async function fetchNbuRates(): Promise<ExchangeRate[]> {
  const res = await axios.get<NbuRateDto[]>(NBU_URL, { params: { json: '' }, timeout: 8000 });
  const rates = mapNbuRates(res.data);
  if (rates.length === 0) throw new Error('НБУ не повернув курси USD/EUR');
  return rates;
}
