import type { KeyboardEvent } from 'react';

/** Enter in a box inside the editor must not save the article's draft (the form around it). */
export function preventEnterSubmit(event: KeyboardEvent<HTMLInputElement>) {
  if (event.key === 'Enter') event.preventDefault();
}

/** Like `preventEnterSubmit`, and Enter also runs `apply`: a dialog's key handler. */
export function applyOnEnter(apply: () => void) {
  return (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== 'Enter') return;
    event.preventDefault();
    apply();
  };
}
