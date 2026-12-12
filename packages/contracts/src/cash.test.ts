import { describe, expect, it } from 'vitest';
import {
  cashExpectation,
  closingNeedsNote,
  splitForeignCash,
  submitCashClosingRequestSchema,
} from './cash.js';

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

describe('foreign cash paying several lines', () => {
  it('shares the amount by each line in VND, to the cent', () => {
    expect(splitForeignCash(20, [100_000, 300_000])).toEqual([5, 15]);
    expect(splitForeignCash(10, [1_000, 1_000, 1_000])).toEqual([3.34, 3.33, 3.33]);
    expect(splitForeignCash(19.99, [450_000])).toEqual([19.99]);
  });

  it('adds back up to the amount paid', () => {
    const parts = splitForeignCash(33.33, [123_456, 7_890, 50_000]);
    expect(parts.reduce((sum, part) => sum + Math.round(part * 100), 0)).toBe(3333);
  });

  it('leaves a line of no VND with none', () => {
    expect(splitForeignCash(20, [0, 400_000])).toEqual([0, 20]);
  });

  it('counts a split payment as foreign cash only, none of it as VND', () => {
    const lines = [100_000, 300_000];
    const parts = splitForeignCash(20, lines);
    const figures = cashExpectation(
      lines.map((amountVnd, index) => cash(amountVnd, ['USD', (parts[index] ?? 0).toFixed(2)])),
      [],
    );
    expect(figures.expectedVnd).toBe(0);
    expect(figures.foreignCash).toEqual([
      { currency: 'USD', amount: '20.00', countedAsVnd: 400_000 },
    ]);
  });
});

describe('closing request', () => {
  const base = {
    requestId: '0b8d3c3e-2c5b-4f61-9a43-0d1f0e7b6a10',
    expectedVnd: -1_810_000,
    countedVnd: 190_000,
    note: '',
  };

  it('takes the cash the owner handed over, none by default', () => {
    expect(submitCashClosingRequestSchema.parse(base).receivedFromOwnerVnd).toBe(0);
    expect(
      submitCashClosingRequestSchema.parse({ ...base, receivedFromOwnerVnd: 2_000_000 })
        .receivedFromOwnerVnd,
    ).toBe(2_000_000);
  });

  it("names whose drawer the owner closes, or nobody's", () => {
    expect(submitCashClosingRequestSchema.parse(base).userId).toBeUndefined();
    expect(submitCashClosingRequestSchema.parse({ ...base, userId: 'u1' }).userId).toBe('u1');
  });
});
