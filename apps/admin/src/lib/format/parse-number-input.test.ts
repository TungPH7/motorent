import { describe, expect, it } from 'vitest';
import { parseNumberInput } from './parse-number-input';

describe('parseNumberInput', () => {
  it('keeps digits only for a whole number', () => {
    expect(parseNumberInput('1.234 km', 0)).toEqual({
      integer: '1234',
      fraction: null,
      value: 1234,
    });
    expect(parseNumberInput('', 0)).toEqual({ integer: '', fraction: null, value: null });
  });

  it('reads the last "," or "." as the decimal mark', () => {
    expect(parseNumberInput('3,4', 1).value).toBe(3.4);
    expect(parseNumberInput('3.4', 1).value).toBe(3.4);
    expect(parseNumberInput('1.234,5', 1).value).toBe(1234.5);
  });

  it('keeps a mark typed last so the user can go on typing the decimals', () => {
    expect(parseNumberInput('3,', 1)).toEqual({ integer: '3', fraction: '', value: 3 });
  });

  it('drops extra decimals and digits beyond a safe whole number', () => {
    expect(parseNumberInput('3,45', 1)).toEqual({ integer: '3', fraction: '4', value: 3.4 });
    expect(parseNumberInput('3,45', 2).value).toBe(3.45);
    expect(parseNumberInput('9'.repeat(20), 0).integer).toHaveLength(15);
  });

  it('drops a stray mark typed after the decimals', () => {
    expect(parseNumberInput('3,4,', 1).value).toBe(3.4);
    expect(parseNumberInput('3,4.', 1).value).toBe(3.4);
    expect(parseNumberInput('1.234,', 1)).toEqual({ integer: '1234', fraction: '', value: 1234 });
  });
});
