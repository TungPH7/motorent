import type { PublicBikeModel, PublicSite } from '@motorent/contracts/public-site';
import { METERS_PER_KM } from '@motorent/contracts/delivery-fee';
import { useTranslations } from 'next-intl';
import { ModelGrid } from '~/components/bikes/model-grid/model-grid';
import type { Locale } from '~/config/i18n';
import { ROUTES } from '~/config/routes';
import { Link } from '~/i18n/navigation';
import { cheapestDayVnd } from '~/lib/bikes/cheapest-day-price';
import { formatVnd } from '~/lib/format/money';
import { GoogleRating } from '../google-rating/google-rating';
import { HomeHero } from '../home-hero/home-hero';
import page from '~/styles/page.module.css';
import styles from './home-page.module.css';

/** The home page shows the first models only (cheapest first, the api's order); the list has all. */
export const HOME_MODEL_LIMIT = 6;

export interface HomePageProps {
  site: PublicSite;
  models: readonly PublicBikeModel[];
  locale: Locale;
  now: Date;
}

/**
 * The home page: the hero (the rider photo, the title, the price card and the ring chat button,
 * plan 5b), the bikes with today's status, the Google rating and the prices in short.
 */
export function HomePage({ site, models, locale, now }: HomePageProps) {
  const t = useTranslations('home');
  const tBikes = useTranslations('bikes');
  const cheapest = cheapestDayVnd(models);
  const freeKm = site.delivery.freeDistanceMeters / METERS_PER_KM;
  return (
    <main id="main" className={styles.main}>
      <HomeHero site={site} models={models} locale={locale} now={now} />
      <section aria-labelledby="home-bikes" className={`${page.container} ${styles.section}`}>
        <h2 id="home-bikes" className={page.heading}>
          {t('bikesHeading')}
        </h2>
        {models.length > 0 ? (
          <>
            <ModelGrid
              models={models.slice(0, HOME_MODEL_LIMIT)}
              locale={locale}
              rates={site.rates}
              now={now}
              headingLevel={3}
            />
            <Link href={ROUTES.bikes} className={page.textLink}>
              {t('seeBikes')}
            </Link>
          </>
        ) : (
          <p>{tBikes('empty')}</p>
        )}
      </section>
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
