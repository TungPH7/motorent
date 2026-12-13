import type { PublicSite } from '@motorent/contracts/public-site';
import { useLocale, useTranslations } from 'next-intl';
import { defaultLocale, isLocale } from '~/config/i18n';
import { ROUTES } from '~/config/routes';
import { Link } from '~/i18n/navigation';
import { formatOpeningHours } from '~/lib/format/opening-hours';
import { shopDisplayName } from '~/lib/site/shop-name';
import { telHref } from '~/lib/site/tel-href';
import { LanguageLinks } from '../language-picker/language-links';
import styles from './site-footer.module.css';

/** The shop's contact details and hours (from A2), the languages, the year. */
export function SiteFooter({ site, year }: { site: PublicSite; year: number }) {
  const t = useTranslations('footer');
  const tSite = useTranslations('site');
  const tNav = useTranslations('nav');
  const active = useLocale();
  const locale = isLocale(active) ? active : defaultLocale;
  const name = shopDisplayName(site) || tSite('fallbackName');
  const hours = site.openingHours ? formatOpeningHours(site.openingHours, locale, t('closed')) : [];
  const hasContact = Boolean(site.address || site.phone || site.email);
  return (
    <footer className={styles.footer}>
      <div className={styles.inner}>
        {hasContact && (
          <section aria-labelledby="footer-contact" className={styles.block}>
            <h2 id="footer-contact" className={styles.heading}>
              {t('contact')}
            </h2>
            <dl className={styles.facts}>
              {site.address && (
                <div>
                  <dt>{t('address')}</dt>
                  <dd>{site.address}</dd>
                </div>
              )}
              {site.phone && (
                <div>
                  <dt>{t('phone')}</dt>
                  <dd>
                    <a href={telHref(site.phone)}>{site.phone}</a>
                  </dd>
                </div>
              )}
              {site.email && (
                <div>
                  <dt>{t('email')}</dt>
                  <dd>
                    <a href={`mailto:${site.email}`}>{site.email}</a>
                  </dd>
                </div>
              )}
            </dl>
          </section>
        )}
        {hours.length > 0 && (
          <section aria-labelledby="footer-hours" className={styles.block}>
            <h2 id="footer-hours" className={styles.heading}>
              {t('hours')}
            </h2>
            <dl className={styles.hours}>
              {hours.map((row) => (
                <div key={row.day} className={styles.hour}>
                  <dt>{row.day}</dt>
                  <dd>{row.text}</dd>
                </div>
              ))}
            </dl>
          </section>
        )}
        <section aria-labelledby="footer-languages" className={styles.block}>
          <h2 id="footer-languages" className={styles.heading}>
            {t('languages')}
          </h2>
          <LanguageLinks layout="inline" />
        </section>
      </div>
      <div className={styles.bottom}>
        <p>{t('rights', { year, shop: name })}</p>
        <Link href={ROUTES.privacy} className={styles.bottomLink}>
          {tNav('privacy')}
        </Link>
      </div>
    </footer>
  );
}
