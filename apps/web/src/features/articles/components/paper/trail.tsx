import { Fragment } from 'react';
import { Link } from '~/i18n/navigation';
import { Steady } from './steady';
import print from './paper-type.module.css';
import styles from './trail.module.css';

export interface TrailProps {
  label: string;
  /** The pages above this one, the home page first. */
  items: readonly { name: string; href: string }[];
}

/** The way back: Home / Travel guides. */
export function Trail({ label, items }: TrailProps) {
  return (
    <nav aria-label={label} className={styles.trail}>
      {items.map(({ name, href }, index) => (
        <Fragment key={href}>
          {index > 0 && (
            <span aria-hidden="true">
              <Steady words="/" />
            </span>
          )}
          <Link href={href} className={print.hit}>
            <Steady words={name} />
          </Link>
        </Fragment>
      ))}
    </nav>
  );
}
