import type { Rates } from '@motorent/contracts/public-site';
import { describe, expect, it } from 'vitest';
import { formatEstimate, formatVnd } from './money';

/** Intl writes no-break spaces; the tests read them as plain spaces. */
const plain = (text: string | null) => text?.replace(/[\u00a0\u202f]/g, ' ') ?? null;

const NOW = new Date('2026-12-13T06:00:00Z');
const RATES: Rates = {
  base: 'VND',
  perVnd: { USD: 0.0000393, EUR: 0.0000362, KRW: 0.0546, JPY: 0.00597, CNY: 0.000284 },
  fetchedAt: '2026-12-13T00:00:00.000Z',
};

describe('formatVnd', () => {
  it('writes VND the way each language does', () => {
    expect(plain(formatVnd(150_000, 'en'))).toBe('₫150,000');
    expect(plain(formatVnd(150_000, 'vi'))).toBe('150.000 ₫');
    expect(plain(formatVnd(150_000, 'ko'))).toBe('₫150,000');
  });
});

describe('formatEstimate', () => {
  it("estimates in the page language's currency, whole units, KRW and JPY without decimals", () => {
    expect(plain(formatEstimate(150_000, 'en', RATES, NOW))).toBe('≈ $6');
    expect(plain(formatEstimate(150_000, 'fr', RATES, NOW))).toBe('≈ 5 €');
    expect(plain(formatEstimate(150_000, 'ko', RATES, NOW))).toBe('≈ ₩8,190');
    expect(plain(formatEstimate(150_000, 'ja', RATES, NOW))).toBe('≈ ￥895');
    expect(plain(formatEstimate(150_000, 'zh', RATES, NOW))).toBe('≈ ¥43');
  });

  it('shows no estimate in Vietnamese, without rates, or with rates older than 72 hours', () => {
    expect(formatEstimate(150_000, 'vi', RATES, NOW)).toBeNull();
    expect(formatEstimate(150_000, 'en', null, NOW)).toBeNull();
    const old = { ...RATES, fetchedAt: '2026-12-10T05:59:59.000Z' };
    expect(formatEstimate(150_000, 'en', old, NOW)).toBeNull();
    const justFresh = { ...RATES, fetchedAt: '2026-12-10T06:00:00.000Z' };
    expect(formatEstimate(150_000, 'en', justFresh, NOW)).not.toBeNull();
  });
});
