import type { FieldPath, FieldValues, UseFormReturn } from 'react-hook-form';
import type { DynamicTranslate } from '~/i18n/use-dynamic-translations';
import { ApiError } from '~/lib/http/api-error';

/**
 * Puts the api's field errors under their fields: `errors.<message>` (a code such as
 * CONFLICT_USERNAME_TAKEN), else `validation.<message>` (a zod issue), else `validation.invalid`.
 * `values` fill the placeholders of those messages (the api names a rule, not its numbers).
 * Returns true when at least one field got an error.
 */
export function applyServerErrors<T extends FieldValues>(
  form: Pick<UseFormReturn<T>, 'setError'>,
  error: unknown,
  t: DynamicTranslate,
  values: Record<string, string | number> = {},
): boolean {
  if (!(error instanceof ApiError)) return false;
  let applied = false;
  for (const fieldError of error.fieldErrors) {
    if (fieldError.field === undefined) continue;
    const key = [`errors.${fieldError.message}`, `validation.${fieldError.message}`].find((k) =>
      t.has(k),
    );
    form.setError(fieldError.field as FieldPath<T>, {
      type: 'server',
      message: t(key ?? 'validation.invalid', values),
    });
    applied = true;
  }
  return applied;
}
