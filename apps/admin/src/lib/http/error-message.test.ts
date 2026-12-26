import { describe, expect, it } from 'vitest';
import type { DynamicTranslate } from '~/i18n/use-dynamic-translations';
import { translateVi } from '~/testing/translate-vi';
import { ApiError } from './api-error';
import { codeMessage, errorMessage } from './error-message';

const KNOWN = new Set(['errors.NOT_FOUND', 'errors.UNKNOWN']);
const t: DynamicTranslate = Object.assign(
  (key: string, values?: Record<string, string | number>) => translateVi(key, values),
  { has: (key: string) => KNOWN.has(key) },
);

describe('codeMessage', () => {
  it('translates a known code', () => {
    expect(codeMessage(t, 'NOT_FOUND')).toBe(translateVi('errors.NOT_FOUND'));
  });

  it('falls back to the generic message for a code this build does not know', () => {
    expect(codeMessage(t, 'SOMETHING_NEW')).toBe(translateVi('errors.UNKNOWN'));
  });
});

describe('errorMessage', () => {
  it('translates the code of an api error, and anything else as unknown', () => {
    expect(errorMessage(t, new ApiError(404, 'NOT_FOUND'))).toBe(translateVi('errors.NOT_FOUND'));
    expect(errorMessage(t, new Error('boom'))).toBe(translateVi('errors.UNKNOWN'));
  });
});
