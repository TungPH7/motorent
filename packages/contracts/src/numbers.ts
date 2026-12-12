/** Throws a RangeError unless `value` is a whole number in [0, max]: a programming error, not user input. */
export function assertWholeNumber(name: string, value: number, max: number): void {
  if (!Number.isInteger(value) || value < 0 || value > max) {
    throw new RangeError(`${name} must be a whole number from 0 to ${max}, got ${value}`);
  }
}

/** ⌊a ÷ b⌋ for non-negative safe integers, exact even where the floating-point quotient is not. */
export function divFloor(a: number, b: number): number {
  let quotient = Math.floor(a / b);
  if (quotient * b > a) quotient -= 1;
  if ((quotient + 1) * b <= a) quotient += 1;
  return quotient;
}
