import type { PublicSite } from '@motorent/contracts/public-site';
import { useTranslations } from 'next-intl';
import { ContactLink } from '~/components/contact-link/contact-link';
import type { Locale } from '~/config/i18n';
import { formatOpeningHours } from '~/lib/format/opening-hours';
import { mapsSearchUrl } from '~/lib/site/maps-link';
import { telHref } from '~/lib/site/tel-href';
import styles from './shop-details.module.css';

export interface ShopDetailsProps {
  site: PublicSite;
  locale: Locale;
  /** Makes the ids of the two headings unique on the page. */
  idPrefix: string;
  /** When given, the address is followed by a link to it on a map with this text. */
  mapLinkLabel?: string;
}

/**
 * The shop's contact details and opening hours (from A2) as two blocks, each left out when the
 * shop has set nothing for it. The footer and the contact page both show them.
 */
export function ShopDetails({ site, locale, idPrefix, mapLinkLabel }: ShopDetailsProps) {
  const t = useTranslations('footer');
  const hours = site.openingHours ? formatOpeningHours(site.openingHours, locale, t('closed')) : [];
  const hasContact = Boolean(site.address || site.phone || site.email);
  return (
    <>
      {hasContact && (
        <section aria-labelledby={`${idPrefix}-contact`} className={styles.block}>
          <h2 id={`${idPrefix}-contact`} className={styles.heading}>
            {t('contact')}
          </h2>
          <dl className={styles.facts}>
            {site.address && (
              <div>
                <dt>{t('address')}</dt>
                <dd>
                  {site.address}
                  {mapLinkLabel && (
                    <a
                      href={mapsSearchUrl(site.address)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={styles.mapLink}
                    >
                      {mapLinkLabel}
                    </a>
                  )}
                </dd>
              </div>
            )}
            {site.phone && (
              <div>
                <dt>{t('phone')}</dt>
                <dd>
                  <ContactLink method="call" href={telHref(site.phone)}>
                    {site.phone}
                  </ContactLink>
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
        <section aria-labelledby={`${idPrefix}-hours`} className={styles.block}>
          <h2 id={`${idPrefix}-hours`} className={styles.heading}>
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
    </>
  );
}
