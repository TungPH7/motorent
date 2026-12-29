import signDigitsUrl from '@motorent/brand/fonts/google-sans-flex-sign-digits.woff2';
import { preload } from 'react-dom';

/**
 * Asks the browser for the digits of the leaves with the page itself (3 KB). Found only by the
 * stylesheet, they came after it, and on a slow connection the leaves stayed blank meanwhile
 * (price-tokens.module.css). Apart from config/fonts.ts, whose faces belong to every page.
 */
export function preloadDigits(): void {
  preload(signDigitsUrl, { as: 'font', type: 'font/woff2', crossOrigin: 'anonymous' });
}
