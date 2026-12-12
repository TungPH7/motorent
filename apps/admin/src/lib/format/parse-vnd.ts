import { parseNumberInput } from './parse-number-input';

/** An amount typed or pasted ("150.000 đ", "150,000", "150000") as whole đồng; null when empty. */
export function parseVnd(input: string): number | null {
  return parseNumberInput(input, 0).value;
}
