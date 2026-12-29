import { letterUnits } from '~/lib/format/ring-text';

/** From these lengths on, in Latin letters, a headline is set smaller (paper-tokens.module.css). */
const MEDIUM_UNITS = 60;
const LONG_UNITS = 80;

/** `data-length` of a headline: undefined at its drawn size. */
export function headlineLength(title: string): 'medium' | 'long' | undefined {
  const units = letterUnits(title);
  if (units >= LONG_UNITS) return 'long';
  return units >= MEDIUM_UNITS ? 'medium' : undefined;
}
