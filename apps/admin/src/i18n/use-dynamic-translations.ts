import { useTranslations } from 'use-intl';

/** `t` for keys built at runtime (`errors.${code}`), with `has` to test them first. */
export interface DynamicTranslate {
  (key: string, values?: Record<string, string | number>): string;
  has(key: string): boolean;
}

/**
 * The typed translator only accepts keys it knows at compile time; codes from the api are only known
 * at runtime. This is the one place that widens it.
 */
export function useDynamicTranslations(): DynamicTranslate {
  return useTranslations() as unknown as DynamicTranslate;
}
