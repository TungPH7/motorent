import { ArrowLeft } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import styles from './page-header.module.css';

export interface PageHeaderProps {
  title: string;
  subtitle?: string | undefined;
  /** Buttons or links on the right, such as "Add". */
  actions?: ReactNode;
  /** A link back to the parent screen, above the title. */
  back?: { to: string; label: string } | undefined;
}

/** Title row of a screen. */
export function PageHeader({ title, subtitle, actions, back }: PageHeaderProps) {
  return (
    <header className={styles.header}>
      <div className={styles.heading}>
        {back !== undefined && (
          <Link to={back.to} className={styles.back}>
            <ArrowLeft aria-hidden="true" className={styles.backIcon} />
            {back.label}
          </Link>
        )}
        <h1 className={styles.title}>{title}</h1>
        {subtitle !== undefined && <p className={styles.subtitle}>{subtitle}</p>}
      </div>
      {actions !== undefined && <div className={styles.actions}>{actions}</div>}
    </header>
  );
}
