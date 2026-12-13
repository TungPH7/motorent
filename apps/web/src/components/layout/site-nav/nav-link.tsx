'use client';

import type { ReactNode } from 'react';
import { Link } from '~/i18n/navigation';
import styles from './site-nav.module.css';
import { useIsCurrentPage } from './use-nav-link';

/** A link of the main navigation; the label is translated on the server. */
export function NavLink({ href, children }: { href: string; children: ReactNode }) {
  const current = useIsCurrentPage(href);
  return (
    <Link href={href} className={styles.link} aria-current={current ? 'page' : undefined}>
      {children}
    </Link>
  );
}
