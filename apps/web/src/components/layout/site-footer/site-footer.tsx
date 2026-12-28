import { SITE_PAGES, type SitePage } from '@motorent/contracts/articles';
import type { PublicSite } from '@motorent/contracts/public-site';
import { useLocale, useTranslations } from 'next-intl';
import type { CSSProperties } from 'react';
import { CookieSettingsButton } from '../cookie-settings-button/cookie-settings-button';
import { defaultLocale, isLocale } from '~/config/i18n';
import { PAGE_PATHS } from '~/config/routes';
import { Link } from '~/i18n/navigation';
import { shopDisplayName } from '~/lib/site/shop-name';
import { LanguageLinks } from '../language-picker/language-links';
import { ShopDetails } from '../shop-details/shop-details';
import styles from './site-footer.module.css';

/** The privacy page is always there: without a CMS article it shows its built-in text. */
const ALWAYS_LINKED: SitePage = 'PRIVACY';

/**
 * The browser never keeps the footer still while the page grows above it (ruling P-20). On the
 * home page a fast reader may reach the foot before the story mounts; with the footer as the
 * scroll anchor, the story would open above the screen and frames 4–9 would go by unseen. In the
 * HTML rather than a sheet: it adds nothing to the render-blocking stylesheets, and a rule that
 * comes with the story is too late for WebKit, which keeps the anchor it already chose.
 */
const NEVER_AN_ANCHOR: CSSProperties = { overflowAnchor: 'none' };

export interface SiteFooterProps {
  site: PublicSite;
  year: number;
  /** The site pages the CMS has published in this language. */
  livePages: readonly SitePage[];
  /** Measurement is on: the guest may reopen the cookie banner from here. */
  showCookieSettings?: boolean;
}

/** The shop's contact details and hours (from A2), the live pages, the languages, the year. */
export function SiteFooter({ site, year, livePages, showCookieSettings = false }: SiteFooterProps) {
  const t = useTranslations('footer');
  const tSite = useTranslations('site');
  const tNav = useTranslations('nav.pages');
  const active = useLocale();
  const locale = isLocale(active) ? active : defaultLocale;
  const name = shopDisplayName(site) || tSite('fallbackName');
  const links = SITE_PAGES.filter((page) => page === ALWAYS_LINKED || livePages.includes(page));
  return (
    <footer className={styles.footer} style={NEVER_AN_ANCHOR}>
      <div className={styles.inner}>
        <ShopDetails site={site} locale={locale} idPrefix="footer" />
        <section aria-labelledby="footer-languages" className={styles.block}>
          <h2 id="footer-languages" className={styles.heading}>
            {t('languages')}
          </h2>
          <LanguageLinks layout="inline" />
        </section>
      </div>
      <div className={styles.bottom}>
        <p>{t('rights', { year, shop: name })}</p>
        <ul className={styles.pages}>
          {links.map((page) => (
            <li key={page}>
              <Link href={PAGE_PATHS[page]} className={styles.bottomLink}>
                {tNav(page)}
              </Link>
            </li>
          ))}
          {showCookieSettings && (
            <li>
              <CookieSettingsButton />
            </li>
          )}
        </ul>
      </div>
    </footer>
  );
}
