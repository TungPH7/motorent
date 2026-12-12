import { ApiError } from '~/lib/http/api-error';

/**
 * The api's field errors under the form's own field names, for forms that name a field otherwise
 * (e.g. the api's `payment.rentVnd` is the form's `rentPaidVnd`). Other errors pass unchanged.
 */
export function renameFieldErrors(error: unknown, formFieldOf: Readonly<Record<string, string>>) {
  if (!(error instanceof ApiError)) return error;
  return new ApiError(
    error.status,
    error.code,
    error.fieldErrors.map((fieldError) => ({
      ...fieldError,
      field:
        fieldError.field === undefined
          ? undefined
          : (formFieldOf[fieldError.field] ?? fieldError.field),
    })),
  );
}
