import { describe, expect, it } from 'vitest';
import { cashExpectation, closingNeedsNote } from './cash.js';

const cash = (amountVnd: number, foreign: [string, string] | null = null) => ({
  amountVnd,
  method: 'CASH' as const,
  foreignCurrency: foreign?.[0] ?? null,
  foreignAmount: foreign?.[1] ?? null,
});

describe('cash closing', () => {
  it('expects the cash taken, plus cash deposits taken, less cash deposits refunded', () => {
    const figures = cashExpectation(
      [
        cash(450_000),
        cash(-50_000),
        cash(500_000, ['USD', '20.00']),
        { ...cash(300_000), method: 'TRANSFER' },
        { ...cash(100_000), method: 'DEPOSIT' },
      ],
      [
        { kind: 'RECEIVED', amountVnd: 2_000_000, method: 'CASH' },
        { kind: 'RECEIVED', amountVnd: 1_000_000, method: 'TRANSFER' },
        { kind: 'REFUNDED', amountVnd: 1_810_000, method: 'CASH' },
        { kind: 'DEDUCTED', amountVnd: 190_000, method: 'CASH' },
      ],
    );
    expect(figures).toEqual({
      cashPaymentsVnd: 400_000,
      depositsReceivedVnd: 2_000_000,
      depositsRefundedVnd: 1_810_000,
      expectedVnd: 590_000,
      foreignCash: [{ currency: 'USD', amount: '20.00', countedAsVnd: 500_000 }],
    });
  });

  it('adds foreign cash by currency without floating errors', () => {
    const figures = cashExpectation(
      [cash(2_500, ['USD', '0.1']), cash(5_000, ['USD', '0.20'])],
      [],
    );
    expect(figures.foreignCash).toEqual([{ currency: 'USD', amount: '0.30', countedAsVnd: 7_500 }]);
  });

  it('needs a note only when the count differs', () => {
    expect(closingNeedsNote(590_000, 590_000, '')).toBe(false);
    expect(closingNeedsNote(590_000, 580_000, '')).toBe(true);
    expect(closingNeedsNote(590_000, 580_000, '  ')).toBe(true);
    expect(closingNeedsNote(590_000, 580_000, 'Thiếu 10k')).toBe(false);
  });
});
