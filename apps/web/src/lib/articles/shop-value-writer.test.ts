import type { ShopValue } from '@motorent/contracts/shop-values';
import { describe, expect, it, vi } from 'vitest';
import { shopValueWriter } from './shop-value-writer';

vi.mock('next-intl/server', async () =>
  (await import('~/testing/intl-server-mock')).intlServerMock(),
);

const VALUES: Record<string, ShopValue | null> = {
  'MODEL_DAY:m1': { type: 'VND', amount: 150_000 },
  DELIVERY_FREE_DISTANCE: { type: 'DISTANCE', meters: 2_000 },
  'MODEL_DAY:gone': null,
};

describe('shopValueWriter', () => {
  it('writes the shop numbers in the language of the page', async () => {
    const write = await shopValueWriter(VALUES, 'en');
    expect(write({ key: 'MODEL_DAY', modelId: 'm1' })).toBe('150.000\u00a0₫');
    expect(write({ key: 'DELIVERY_FREE_DISTANCE', modelId: null })).toBe('2 km');
  });

  it('writes a dash for a number that is gone or was never there', async () => {
    const write = await shopValueWriter(VALUES, 'en');
    expect(write({ key: 'MODEL_DAY', modelId: 'gone' })).toBe('—');
    expect(write({ key: 'MODEL_DAY', modelId: 'nope' })).toBe('—');
  });
});
