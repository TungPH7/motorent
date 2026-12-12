import { describe, expect, it } from 'vitest';
import { ApiError } from '~/lib/http/api-error';
import { renameFieldErrors } from './rename-field-errors';

describe('renameFieldErrors', () => {
  it("puts the api's field errors under the form's names, keeping the others", () => {
    const renamed = renameFieldErrors(
      new ApiError(422, 'VALIDATION_FAILED', [
        { field: 'payment.rentVnd', message: 'paymentTooHigh' },
        { field: 'paperNumber', message: 'tooLong' },
      ]),
      { 'payment.rentVnd': 'rentPaidVnd' },
    );
    expect(renamed).toBeInstanceOf(ApiError);
    expect(renamed).toMatchObject({
      status: 422,
      code: 'VALIDATION_FAILED',
      fieldErrors: [
        { field: 'rentPaidVnd', message: 'paymentTooHigh' },
        { field: 'paperNumber', message: 'tooLong' },
      ],
    });
  });

  it('leaves an error that is not from the api alone', () => {
    const error = new Error('offline');
    expect(renameFieldErrors(error, {})).toBe(error);
  });
});
