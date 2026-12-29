'use client';

import { useOpenLetter } from './use-open-letter';

/** Opens the folded letter that the address or a link on the page names; draws nothing. */
export function OpenLetter() {
  useOpenLetter();
  return null;
}
