import { describe, expect, it } from 'vitest';
import {
  createContractBookRequestSchema,
  missingPaperNumbers,
  parsePaperNumber,
} from './alerts.js';

describe('paper books', () => {
  it('reads the book prefix and number of a paper number', () => {
    expect(parsePaperNumber('A0007')).toEqual({ prefix: 'A', number: 7 });
    expect(parsePaperNumber('0123')).toEqual({ prefix: '', number: 123 });
    for (const key of ['HD2026A12', 'ABC', '', 'A1234567890']) {
      expect(parsePaperNumber(key)).toBeNull();
    }
  });

  it('lists the numbers skipped below the highest one used or voided', () => {
    const book = { firstNumber: 1, lastNumber: 50 };
    expect(missingPaperNumbers(book, [1, 2, 3, 5, 8], [4])).toEqual([6, 7]);
    expect(missingPaperNumbers(book, [], [])).toEqual([]);
    expect(missingPaperNumbers(book, [1, 2, 60], [])).toEqual([]);
    expect(missingPaperNumbers(book, [1], [10])).toEqual([2, 3, 4, 5, 6, 7, 8, 9]);
  });

  it('refuses a book running backwards or longer than 10,000 sheets', () => {
    const ok = (firstNumber: number, lastNumber: number) =>
      createContractBookRequestSchema.safeParse({ prefix: 'A', firstNumber, lastNumber }).success;
    expect(ok(50, 1)).toBe(false);
    expect(ok(1, 10_001)).toBe(false);
    expect(ok(1, 10_000)).toBe(true);
  });
});
