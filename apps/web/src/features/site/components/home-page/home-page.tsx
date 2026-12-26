import type { PublicBikeModel, PublicSite } from '@motorent/contracts/public-site';
import { METERS_PER_KM } from '@motorent/contracts/delivery-fee';
import { useTranslations } from 'next-intl';
import { LivingPhoto } from '~/components/bikes/living-photo/living-photo';
import { ThemeDecor } from '~/components/theme-decor/theme-decor';
import { ModelGrid } from '~/components/bikes/model-grid/model-grid';
import type { Locale } from '~/config/i18n';
import { ROUTES } from '~/config/routes';
import { Link } from '~/i18n/navigation';
import { heroModel } from '~/lib/bikes/hero-model';
import { formatVnd } from '~/lib/format/money';
import { GoogleRating } from '../google-rating/google-rating';
import { modelPhotos } from '~/lib/photos/model-photos';
import page from '~/styles/page.module.css';
import styles from './home-page.module.css';

/** The home page shows the first models only (cheapest first, the api's order); the list has all. */
export const HOME_MODEL_LIMIT = 6;

/** The hero photo's width: the full screen on a phone, half the content width beside the text. */
const HERO_IMAGE_SIZES = '(min-width: 64rem) 36rem, 100vw';

export interface HomePageProps {
  site: PublicSite;
  models: readonly PublicBikeModel[];
  locale: Locale;
  now: Date;
}

/**
 * The home page of Phase 1b (§6.6.1): the title (the LCP, in the server's HTML), the electric
 * bike's photo (a living photo where it has a depth map, plan 5a), the bikes with today's status,
 * and the prices in short.
 */
export function HomePage({ site, models, locale, now }: HomePageProps) {
  const t = useTranslations('home');
  const tGreeting = useTranslations('themes.greeting');
  const tBikes = useTranslations('bikes');
  const hero = heroModel(models);
  const heroPhoto = hero ? modelPhotos(hero)[0] : undefined;
  const dayPrices = models.map((model) => model.dayVnd).filter((vnd) => vnd > 0);
  const cheapest = dayPrices.length > 0 ? Math.min(...dayPrices) : null;
  const freeKm = site.delivery.freeDistanceMeters / METERS_PER_KM;
  return (
    <main id="main" className={page.main}>
      <section className={`${page.container} ${styles.hero}`}>
        <ThemeDecor theme={site.activeTheme} />
        <div className={styles.copy}>
          {site.activeTheme && <p className={styles.greeting}>{tGreeting(site.activeTheme)}</p>}
          <h1 className={page.title}>{t('title')}</h1>
          <p className={page.lead}>{t('lead')}</p>
          <Link href={ROUTES.bikes} className={page.action}>
            {t('seeBikes')}
          </Link>
        </div>
        {hero && heroPhoto && (
          <div className={styles.heroFrame}>
            <LivingPhoto
              src={heroPhoto.src}
              depthSrc={heroPhoto.depthSrc}
              alt={hero.name}
              sizes={HERO_IMAGE_SIZES}
              priority
              className={styles.photo}
            />
          </div>
        )}
      </section>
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
