import { letterUnits } from '~/lib/format/ring-text';

/** From these lengths on, in Latin letters, a headline is set smaller (paper-tokens.module.css). */
const MEDIUM_UNITS = 60;
const LONG_UNITS = 80;

export type HeadlineLength = 'medium' | 'long';

/** The share of its drawn size a long headline has; the test compares them with the tokens. */
export const HEADLINE_LENGTH_FIT: Record<HeadlineLength, number> = { medium: 0.82, long: 0.7 };

/** `data-length` of a headline: undefined at its drawn size. */
export function headlineLength(title: string): HeadlineLength | undefined {
  const units = letterUnits(title);
  if (units >= LONG_UNITS) return 'long';
  return units >= MEDIUM_UNITS ? 'medium' : undefined;
}
