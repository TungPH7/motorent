import { describe, expect, it, vi } from 'vitest';
import type { DynamicTranslate } from '~/i18n/use-dynamic-translations';
import { ApiError } from '~/lib/http/api-error';
import { applyServerErrors } from './apply-server-errors';

function translator(): DynamicTranslate {
  const t = vi.fn((key: string, values?: Record<string, string | number>) =>
    values === undefined ? key : `${key} ${JSON.stringify(values)}`,
  );
  return Object.assign(t, { has: (key: string) => key.startsWith('validation.') });
}

describe('applyServerErrors', () => {
  const error = new ApiError(400, 'VALIDATION_FAILED', [
    { field: 'range', message: 'themeRangeTooLong' },
  ]);

  it('hands the values to the message of the rule', () => {
    const setError = vi.fn();
    expect(applyServerErrors({ setError }, error, translator(), { max: 90 })).toBe(true);
    expect(setError).toHaveBeenCalledWith('range', {
      type: 'server',
      message: 'validation.themeRangeTooLong {"max":90}',
    });
  });

  it('needs no values for a message without placeholders', () => {
    const setError = vi.fn();
    applyServerErrors({ setError }, error, translator());
    expect(setError).toHaveBeenCalledWith('range', {
      type: 'server',
      message: 'validation.themeRangeTooLong {}',
    });
  });
});
