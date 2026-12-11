import type { DynamicTranslate } from '~/i18n/use-dynamic-translations';
import { ApiError } from './api-error';

/** The message for any failure: `errors.<code>` when known, else the generic one. */
export function errorMessage(t: DynamicTranslate, error: unknown): string {
  if (error instanceof ApiError && t.has(`errors.${error.code}`)) {
    return t(`errors.${error.code}`);
  }
  return t('errors.UNKNOWN');
}
