import type { PublicSite } from '@motorent/contracts/public-site';
import { SHOP_TIME_ZONE } from '@motorent/contracts/shop-time';
import { useTranslations } from 'next-intl';
import { localeSettings, type Locale } from '~/config/i18n';
import { PRIVACY_UPDATED_ON } from '~/config/legal';
import { shopDisplayName } from '~/lib/site/shop-name';
import { telHref } from '~/lib/site/tel-href';
import page from '~/styles/page.module.css';

/** The sections of the policy, in reading order; each has a heading and a paragraph. */
const SECTIONS = ['collect', 'theme', 'logs', 'chat', 'embeds', 'measurement'] as const;

/**
 * The privacy policy: the site holds no personal data about guests, it measures visits with
 * Google when the shop turns that on, the theme choice stays in the browser, maps and videos are
 * embedded from Google, and the chat buttons hand over to apps with their own policies. The wording
 * is checked before launch (§9).
 */
export function PrivacyPage({ site, locale }: { site: PublicSite; locale: Locale }) {
  const t = useTranslations('privacy');
  const tSite = useTranslations('site');
  const shop = shopDisplayName(site) || tSite('fallbackName');
  const updated = new Intl.DateTimeFormat(localeSettings[locale].languageTag, {
    dateStyle: 'long',
    timeZone: SHOP_TIME_ZONE,
  }).format(new Date(`${PRIVACY_UPDATED_ON}T12:00:00+07:00`));
  return (
    <main id="main" className={`${page.container} ${page.main} ${page.stack} ${page.prose}`}>
      <div>
        <h1 className={page.title}>{t('title')}</h1>
        <p className={page.lead}>{t('lead', { shop })}</p>
      </div>
      {SECTIONS.map((section) => (
        <section key={section} aria-labelledby={`privacy-${section}`} className={page.stackTight}>
          <h2 id={`privacy-${section}`} className={page.heading}>
            {t(`${section}Heading`)}
          </h2>
          <p>{t(section)}</p>
        </section>
      ))}
      {(site.email || site.phone) && (
        <section aria-labelledby="privacy-contact" className={page.stackTight}>
          <h2 id="privacy-contact" className={page.heading}>
            {t('contactHeading')}
          </h2>
          <p>{t('contact')}</p>
          <ul role="list" className={page.plainList}>
            {site.email && (
              <li>
                <a href={`mailto:${site.email}`} className={page.textLink}>
                  {site.email}
                </a>
              </li>
            )}
            {site.phone && (
              <li>
                <a href={telHref(site.phone)} className={page.textLink}>
                  {site.phone}
                </a>
              </li>
            )}
          </ul>
        </section>
      )}
      <p className={page.note}>{t('updated', { date: updated })}</p>
    </main>
  );
}
