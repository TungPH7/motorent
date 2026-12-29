import type { ReactNode } from 'react';
import styles from './section-heading.module.css';

export interface SectionHeadingProps {
  /** Names its section (`aria-labelledby`), and is the anchor links go to. */
  id: string;
  children: ReactNode;
}

/** The heading of a section under the price sign. */
export function SectionHeading({ id, children }: SectionHeadingProps) {
  return (
    <h2 id={id} className={styles.heading}>
      {children}
    </h2>
  );
}

/** A paragraph of such a section. */
export function SectionText({ children }: { children: ReactNode }) {
  return <p className={styles.text}>{children}</p>;
}
