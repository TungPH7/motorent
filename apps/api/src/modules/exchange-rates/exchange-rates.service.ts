import { Injectable, Logger } from '@nestjs/common';
import { RATE_CURRENCIES, type Rates } from '@motorent/contracts/public-site';
import { Clock } from '../../common/clock/clock';
import { PrismaService } from '../../database/prisma.service';
import type { ExchangeRate } from '../../generated/prisma/client';
import { RatesSource } from './rates-source';

/** Rates older than a day are read again (spec §6.6.5: updated every day). */
export const RATES_MAX_AGE_MS = 24 * 60 * 60 * 1000;
/** After a failed read the source is left alone this long, so an outage is not hammered. */
export const RATES_RETRY_MS = 60 * 60 * 1000;

/** The stored rates, or null until every currency the site shows has one. */
function toRates(rows: readonly ExchangeRate[]): Rates | null {
  const byCurrency = new Map(rows.map((row) => [row.currency, row]));
  const found = RATE_CURRENCIES.map((currency) => byCurrency.get(currency));
  if (found.some((row) => row === undefined)) return null;
  const present = found.filter((row): row is ExchangeRate => row !== undefined);
  const oldest = Math.min(...present.map((row) => row.fetchedAt.getTime()));
  return {
    base: 'VND',
    perVnd: Object.fromEntries(present.map((row) => [row.currency, row.perVnd])) as Rates['perVnd'],
    fetchedAt: new Date(oldest).toISOString(),
  };
}

@Injectable()
export class ExchangeRatesService {
  private readonly logger = new Logger(ExchangeRatesService.name);
  private refreshing: Promise<void> | null = null;
  private lastAttemptMs = Number.NEGATIVE_INFINITY;

  constructor(
    private readonly prisma: PrismaService,
    private readonly source: RatesSource,
    private readonly clock: Clock,
  ) {}

  /**
   * The rates as stored, answered at once. When they are a day old (or missing) one read of the
   * source starts in the background; no job runs on a timer.
   */
  async current(): Promise<Rates | null> {
    const rates = toRates(await this.prisma.exchangeRate.findMany());
    const now = this.clock.now().getTime();
    const stale = rates === null || now - Date.parse(rates.fetchedAt) >= RATES_MAX_AGE_MS;
    if (
      stale &&
      this.source.configured &&
      this.refreshing === null &&
      now - this.lastAttemptMs >= RATES_RETRY_MS
    ) {
      this.lastAttemptMs = now;
      this.refreshing = this.refresh().finally(() => {
        this.refreshing = null;
      });
    }
    return rates;
  }

  /** Reads the source and stores every currency at once; a failure keeps the old rates. */
  private async refresh(): Promise<void> {
    try {
      const perVnd = await this.source.fetchPerVnd();
      const fetchedAt = this.clock.now();
      await this.prisma.$transaction(
        RATE_CURRENCIES.map((currency) =>
          this.prisma.exchangeRate.upsert({
            where: { currency },
            create: { currency, perVnd: perVnd[currency], fetchedAt },
            update: { perVnd: perVnd[currency], fetchedAt },
          }),
        ),
      );
    } catch (error) {
      this.logger.warn(
        `Exchange rates not refreshed: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }
}
