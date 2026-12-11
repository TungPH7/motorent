import type { z } from 'zod';

export type Translate = (key: string, values?: Record<string, string | number>) => string;

type CustomError = NonNullable<NonNullable<Parameters<typeof z.config>[0]>['customError']>;
type RawIssue = Parameters<CustomError>[0];

/** Text-like origins count characters; anything else (number, array, date…) counts its own unit. */
const TEXT_ORIGINS = new Set(['string']);

function bound(value: number | bigint): number {
  return Number(value);
}

/**
 * Zod error map that turns every issue into a message of vi.json (`validation.*`), installed once with
 * `z.config({ customError })`. A custom rule names its message with `params.key`.
 */
export function createZodErrorMap(t: Translate): CustomError {
  return (issue: RawIssue): string => {
    switch (issue.code) {
      case 'too_small':
        return TEXT_ORIGINS.has(issue.origin)
          ? t('validation.tooShort', { minimum: bound(issue.minimum) })
          : t('validation.tooSmall', { minimum: bound(issue.minimum) });
      case 'too_big':
        return TEXT_ORIGINS.has(issue.origin)
          ? t('validation.tooLong', { maximum: bound(issue.maximum) })
          : t('validation.tooBig', { maximum: bound(issue.maximum) });
      case 'invalid_format':
        return t('validation.invalidFormat');
      case 'invalid_value':
        return t('validation.invalidOption');
      case 'invalid_type':
        return issue.input === undefined || issue.input === null
          ? t('validation.required')
          : t('validation.invalid');
      case 'custom': {
        const key = (issue.params as Record<string, unknown> | undefined)?.key;
        return typeof key === 'string' ? t(`validation.${key}`) : t('validation.invalid');
      }
      default:
        return t('validation.invalid');
    }
  };
}
