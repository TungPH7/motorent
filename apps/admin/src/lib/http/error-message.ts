import type { DynamicTranslate } from '~/i18n/use-dynamic-translations';
import { ApiError } from './api-error';

/** The message for a stable code: `errors.<code>` when known, else the generic one. */
export function codeMessage(t: DynamicTranslate, code: string): string {
  return t.has(`errors.${code}`) ? t(`errors.${code}`) : t('errors.UNKNOWN');
}

/** The message for any failure: `errors.<code>` when known, else the generic one. */
export function errorMessage(t: DynamicTranslate, error: unknown): string {
  return error instanceof ApiError ? codeMessage(t, error.code) : t('errors.UNKNOWN');
}
