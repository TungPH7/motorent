import { describe, expect, it } from 'vitest';
import { toCsv } from './csv';

describe('toCsv', () => {
  it('quotes commas, quotes and line breaks', () => {
    expect(toCsv(['name'], [['Nguyễn, "Bin"\nB']])).toBe('name\r\n"Nguyễn, ""Bin""\nB"\r\n');
  });

  it('neutralises cells Excel would run as formulas', () => {
    const csv = toCsv(['a', 'b', 'c', 'd'], [['=SUM(A1)', '+84 905', '-x', '@a']]);
    expect(csv.split('\r\n')[1]).toBe("'=SUM(A1),'+84 905,'-x,'@a");
  });

  it('keeps amounts as numbers, negative ones too', () => {
    expect(toCsv(['amount'], [[-100_000], [450_000]])).toBe('amount\r\n-100000\r\n450000\r\n');
  });

  it('ends each line with CRLF and leaves null empty', () => {
    expect(toCsv(['a', 'b'], [[1, null]])).toBe('a,b\r\n1,\r\n');
  });
});
