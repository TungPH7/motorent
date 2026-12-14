import { useTranslations } from 'next-intl';
import { ROUTES } from '~/config/routes';
import { NavLink } from './nav-link';
import styles from './site-nav.module.css';

/** The header's links to the bikes and the prices. */
export function SiteNav() {
  const t = useTranslations('nav');
  return (
    <nav aria-label={t('mainLabel')} className={styles.nav}>
      <ul role="list" className={styles.list}>
        <li>
          <NavLink href={ROUTES.bikes}>{t('bikes')}</NavLink>
        </li>
        <li>
          <NavLink href={ROUTES.prices}>{t('prices')}</NavLink>
        </li>
      </ul>
    </nav>
  );
}
