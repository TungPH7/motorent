import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { formResolver } from './form-resolver';

interface Values {
  amount: number | null;
}
interface Request {
  cash: { amount: number };
}

const MAX = 10;
const schema = z
  .object({ amount: z.number().nullable() })
  .transform((values) => ({ cash: { amount: values.amount ?? 0 } }))
  .pipe(z.object({ cash: z.object({ amount: z.number().max(MAX) }) }));
const options = { fields: {}, shouldUseNativeValidation: false };

describe('formResolver', () => {
  it("puts an error of the request's rules under the form field it comes from", async () => {
    const resolve = formResolver<Values, Request>(schema, { 'cash.amount': 'amount' });
    const result = await resolve({ amount: MAX + 1 }, undefined, options);
    expect(Object.keys(result.errors)).toEqual(['amount']);
    expect(result.errors.amount?.type).toBe('too_big');
  });

  it('gives the request when the values pass', async () => {
    const resolve = formResolver<Values, Request>(schema, { 'cash.amount': 'amount' });
    const result = await resolve({ amount: MAX }, undefined, options);
    expect(result.values).toEqual({ cash: { amount: MAX } });
  });
});
