import type { ReactNode } from 'react';
import styles from './paper-type.module.css';

export interface SteadyProps {
  /** The words as plain text. */
  words: string;
  /** The same words as they are drawn, when that is more than plain text. */
  children?: ReactNode;
}

/**
 * Words that take the same room before and after the brand face comes. No face of a device runs just
 * as wide as the brand one, so at some width of the page every text has a line more in one of them,
 * and the page under it would move. A twin nobody sees, always in the device's face and with a hair
 * less room, takes the most lines either may need: the room is the twin's, whichever face is there.
 * For the words over a page's content, which are there from the first paint. Not for a headline: its
 * size follows its column, so an empty line under it would be there at every width (paper-tokens).
 */
export function Steady({ words, children = words }: SteadyProps) {
  return (
    <span className={styles.steady} data-words={words}>
      <span>{children}</span>
    </span>
  );
}
