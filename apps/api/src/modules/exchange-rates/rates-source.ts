import type { Provider } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { RATE_CURRENCIES, type RateCurrency } from '@motorent/contracts/public-site';
import { z } from 'zod';
import type { AppConfig } from '../../config/app.config';

export type PerVnd = Record<RateCurrency, number>;

/** Where the daily rates come from; tests and machines without one use a stand-in. */
export abstract class RatesSource {
  /** False when no source is set: the api then never asks and the site shows VND alone. */
  abstract readonly configured: boolean;
  abstract fetchPerVnd(): Promise<PerVnd>;
}

export class UnconfiguredRatesSource extends RatesSource {
  readonly configured = false;

  fetchPerVnd(): Promise<PerVnd> {
    return Promise.reject(new Error('No exchange rates source is set (EXCHANGE_RATES_URL).'));
  }
}

/** A slow source must not hold the api's work: the old rates stand meanwhile. */
export const RATES_TIMEOUT_MS = 5_000;

const answerSchema = z.object({
  result: z.literal('success'),
  rates: z.object(
    Object.fromEntries(RATE_CURRENCIES.map((currency) => [currency, z.number().positive()])) as {
      [K in RateCurrency]: z.ZodNumber;
    },
  ),
});

/**
 * ExchangeRate-API's open endpoint with VND as the base (free, no key, updated daily; its terms
 * ask the site to credit it). Any other answer is refused, never guessed at.
 */
export class HttpRatesSource extends RatesSource {
  readonly configured = true;

  constructor(
    private readonly url: string,
    private readonly fetchFn: typeof fetch = fetch,
  ) {
    super();
  }

  async fetchPerVnd(): Promise<PerVnd> {
    const response = await this.fetchFn(this.url, {
      signal: AbortSignal.timeout(RATES_TIMEOUT_MS),
    });
    if (!response.ok) throw new Error(`Exchange rates source answered ${response.status}.`);
    const { rates } = answerSchema.parse(await response.json());
    return Object.fromEntries(
      RATE_CURRENCIES.map((currency) => [currency, rates[currency]]),
    ) as PerVnd;
  }
}

export function ratesSourceFor(url: string): RatesSource {
  return url === '' ? new UnconfiguredRatesSource() : new HttpRatesSource(url);
}

export const ratesSourceProvider: Provider = {
  provide: RatesSource,
  inject: [ConfigService],
  useFactory: (config: ConfigService) =>
    ratesSourceFor(config.get<AppConfig['exchangeRatesUrl']>('app.exchangeRatesUrl', '')),
};
