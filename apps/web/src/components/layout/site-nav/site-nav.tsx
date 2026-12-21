import { useTranslations } from 'next-intl';
import { ROUTES } from '~/config/routes';
import { NavLink } from './nav-link';
import styles from './site-nav.module.css';

/**
 * The header's links to the bikes, the prices and, in a language that has a guide, the guides.
 */
export function SiteNav({ showGuides }: { showGuides: boolean }) {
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
        {showGuides && (
          <li>
            <NavLink href={ROUTES.guides}>{t('guides')}</NavLink>
          </li>
        )}
      </ul>
    </nav>
  );
}
