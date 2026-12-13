import type { NestExpressApplication } from '@nestjs/platform-express';
import type { PublicSite, RateCurrency } from '@motorent/contracts/public-site';
import request from 'supertest';
import { Clock } from '../src/common/clock/clock';
import { PrismaService } from '../src/database/prisma.service';
import { RatesSource } from '../src/modules/exchange-rates/rates-source';
import { createTestApp } from './support/http';

const HOUR_MS = 3_600_000;

type PerVnd = Record<RateCurrency, number>;
const FIRST: PerVnd = { USD: 0.00004, EUR: 0.000036, KRW: 0.055, JPY: 0.006, CNY: 0.00028 };
const SECOND: PerVnd = { USD: 0.000041, EUR: 0.000037, KRW: 0.056, JPY: 0.0061, CNY: 0.00029 };

/** A source whose every answer the test hands out (or refuses) by hand. */
class ManualRatesSource extends RatesSource {
  readonly configured = true;
  calls = 0;
  private pending: { resolve: (rates: PerVnd) => void; reject: (error: Error) => void }[] = [];

  fetchPerVnd(): Promise<PerVnd> {
    this.calls += 1;
    return new Promise((resolve, reject) => this.pending.push({ resolve, reject }));
  }

  answer(rates: PerVnd): void {
    this.pending.shift()?.resolve(rates);
  }

  fail(): void {
    this.pending.shift()?.reject(new Error('source down'));
  }
}

describe('Exchange rates (e2e)', () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;
  const source = new ManualRatesSource();
  let now = new Date('2026-12-14T03:00:00Z');
  const clock = { now: () => now };

  const rates = async () =>
    ((await request(app.getHttpServer()).get('/api/v1/public/site').expect(200)).body as PublicSite)
      .rates;

  /** Waits until the refresh started in the background has written `usd`. */
  async function stored(usd: number): Promise<void> {
    for (let tries = 0; tries < 100; tries += 1) {
      const row = await prisma.exchangeRate.findUnique({ where: { currency: 'USD' } });
      if (row?.perVnd === usd) return;
      await new Promise((resolve) => setTimeout(resolve, 20));
    }
    throw new Error(`USD never became ${usd}`);
  }

  /** Lets a refresh that failed finish before the next read. */
  const settle = () => new Promise((resolve) => setTimeout(resolve, 50));

  beforeAll(async () => {
    app = await createTestApp(undefined, [
      { provide: RatesSource, useValue: source },
      { provide: Clock, useValue: clock },
    ]);
    prisma = app.get(PrismaService);
  });

  afterAll(async () => {
    await app.close();
  });

  it('answers null before the first rates arrive, then the rates', async () => {
    expect(await rates()).toBeNull();
    expect(source.calls).toBe(1);
    source.answer(FIRST);
    await stored(FIRST.USD);
    expect(await rates()).toEqual({ base: 'VND', perVnd: FIRST, fetchedAt: now.toISOString() });
    expect(source.calls).toBe(1);
  });

  it('returns the stored rates at once and refreshes them once when a day old', async () => {
    const fetchedAt = now.toISOString();
    now = new Date(now.getTime() + 25 * HOUR_MS);
    // Two reads find the rates old: both answer at once with them, and one refresh starts.
    const [first, second] = await Promise.all([rates(), rates()]);
    expect(first).toEqual({ base: 'VND', perVnd: FIRST, fetchedAt });
    expect(second).toEqual(first);
    expect(source.calls).toBe(2);
    source.answer(SECOND);
    await stored(SECOND.USD);
    expect(await rates()).toMatchObject({ perVnd: SECOND, fetchedAt: now.toISOString() });
  });

  it('keeps the old rates when the source fails, and tries again an hour later', async () => {
    now = new Date(now.getTime() + 25 * HOUR_MS);
    expect(await rates()).toMatchObject({ perVnd: SECOND });
    expect(source.calls).toBe(3);
    source.fail();
    await settle();
    expect(await rates()).toMatchObject({ perVnd: SECOND });
    expect(source.calls).toBe(3);
    now = new Date(now.getTime() + HOUR_MS);
    expect(await rates()).toMatchObject({ perVnd: SECOND });
    expect(source.calls).toBe(4);
    source.answer(FIRST);
    await stored(FIRST.USD);
  });
});
