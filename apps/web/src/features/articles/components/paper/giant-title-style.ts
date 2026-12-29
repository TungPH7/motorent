import type { CSSProperties } from 'react';
import { heavyTextEm, widestWord } from '~/lib/format/text-fit';

/** The letters are measured, the kerning between them is not: a little more room than the sum. */
const SAFETY = 1.01;

const em = (text: string) => (heavyTextEm(text) * SAFETY).toFixed(3);
const letters = (text: string) => [...text].length;

/** How wide a title runs, on one line and at its widest word, for `.giant` to fit it to the page. */
export function giantTitleStyle(title: string): CSSProperties {
  const word = widestWord(title);
  return {
    '--paper-line-em': em(title),
    '--paper-line-letters': letters(title),
    '--paper-word-em': em(word),
    '--paper-word-letters': letters(word),
  } as CSSProperties;
}
