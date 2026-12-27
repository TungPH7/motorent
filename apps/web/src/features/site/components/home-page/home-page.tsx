import type { PublicBikeModel, PublicSite } from '@motorent/contracts/public-site';
import { METERS_PER_KM } from '@motorent/contracts/delivery-fee';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import type { Locale } from '~/config/i18n';
import { ROUTES } from '~/config/routes';
import { Link } from '~/i18n/navigation';
import { cheapestDayVnd } from '~/lib/bikes/cheapest-day-price';
import { formatVnd } from '~/lib/format/money';
import { GoogleRating } from '../google-rating/google-rating';
import { HomeHero } from '../home-hero/home-hero';
import { IslandSection } from '../island-section/island-section';
import page from '~/styles/page.module.css';
import styles from './home-page.module.css';

export interface HomePageProps {
  site: PublicSite;
  models: readonly PublicBikeModel[];
  locale: Locale;
  now: Date;
  /** The story below the islands (frames 4–9), streamed in a boundary of its own (the page's). */
  story?: ReactNode;
}

/**
 * The home page: the hero (the rider photo, the title, the price card and the ring chat button,
 * plan 5b), the bikes on their cloud islands (hidden without a bike photo), the story below them
 * (plan 5c), the Google rating and the prices in short.
 */
export function HomePage({ site, models, locale, now, story }: HomePageProps) {
  const t = useTranslations('home');
  const cheapest = cheapestDayVnd(models);
  const freeKm = site.delivery.freeDistanceMeters / METERS_PER_KM;
  return (
    <main id="main" className={styles.main}>
      <HomeHero site={site} models={models} locale={locale} now={now} />
      <IslandSection models={models} locale={locale} />
      {story}
      {site.googleRating !== null && (
        <GoogleRating rating={site.googleRating} reviewUrl={site.googleReviewUrl} locale={locale} />
      )}
      {cheapest !== null && (
        <section aria-labelledby="home-prices" className={`${page.container} ${styles.section}`}>
          <h2 id="home-prices" className={page.heading}>
            {t('pricesHeading')}
          </h2>
          <p>{t('fromPrice', { price: formatVnd(cheapest, locale) })}</p>
          {freeKm > 0 && <p>{t('deliveryFree', { km: freeKm })}</p>}
          <Link href={ROUTES.prices} className={page.textLink}>
            {t('seePrices')}
          </Link>
        </section>
      )}
    </main>
  );
}
