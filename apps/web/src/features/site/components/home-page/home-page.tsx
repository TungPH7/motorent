import type { PublicBikeModel, PublicSite } from '@motorent/contracts/public-site';
import type { ReactNode } from 'react';
import type { Locale } from '~/config/i18n';
import { GoogleRating } from '../google-rating/google-rating';
import { HomeHero } from '../home-hero/home-hero';
import { IslandSection } from '../island-section/island-section';
import styles from './home-page.module.css';

export interface HomePageProps {
  site: PublicSite;
  models: readonly PublicBikeModel[];
  locale: Locale;
  now: Date;
  /** The story below the islands (frames 4–9): it mounts on the client, near the viewport. */
  story?: ReactNode;
}

/**
 * The home page: the hero (the rider photo, the title, the price card and the ring chat button,
 * plan 5b), the bikes on their cloud islands (hidden without a bike photo), the story below them
 * (plan 5c), which tells the prices and the delivery, and the Google rating.
 */
export function HomePage({ site, models, locale, now, story }: HomePageProps) {
  return (
    <main id="main" className={styles.main}>
      <HomeHero site={site} models={models} locale={locale} now={now} />
      <IslandSection models={models} locale={locale} />
      {story}
      {site.googleRating !== null && (
        <GoogleRating rating={site.googleRating} reviewUrl={site.googleReviewUrl} locale={locale} />
      )}
    </main>
  );
}
