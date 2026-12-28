import { useTranslations } from 'next-intl';
import { PAGE_PATHS, ROUTES } from '~/config/routes';
import { NavLink } from './nav-link';
import styles from './site-nav.module.css';

export interface SiteNavProps {
  /** The header's pill from 64rem up, or the list in the phone's menu: CSS shows one of the two. */
  placement: 'pill' | 'menu';
  showGuides: boolean;
  showFaq: boolean;
}

/**
 * The header's links to the bikes and the prices and, in a language that has them, the guides and
 * the questions.
 */
export function SiteNav({ placement, showGuides, showFaq }: SiteNavProps) {
  const t = useTranslations('nav');
  return (
    <nav aria-label={t('mainLabel')} className={styles.nav} data-placement={placement}>
      <ul role="list" className={styles.list}>
        <li>
          <NavLink href={ROUTES.bikes}>{t('bikes')}</NavLink>
        </li>
        <li>
          <NavLink href={ROUTES.prices}>{t('prices')}</NavLink>
        </li>
        {showGuides && (
          <li>
            <NavLink href={ROUTES.guides}>{t('short.guides')}</NavLink>
          </li>
        )}
        {showFaq && (
          <li>
            <NavLink href={PAGE_PATHS.FAQ}>{t('short.faq')}</NavLink>
          </li>
        )}
      </ul>
    </nav>
  );
}
