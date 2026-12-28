import type { GoogleRating } from '@motorent/contracts/settings';
import { localeSettings, type Locale } from '~/config/i18n';

/** The highest score a Google rating can have. */
export const GOOGLE_RATING_MAX_STARS = 5;

const PERCENT = 100;

export interface GoogleRatingView {
  /** The score with one decimal, written the way the page's language writes numbers. */
  stars: string;
  /** The number of reviews, written the same way. */
  count: string;
  /** How much of the five stars is filled, 0 to 100. */
  fillPercent: number;
}

/** A score with one decimal, always, the way a language writes numbers. */
export function formatScore(stars: number, languageTag: string): string {
  return new Intl.NumberFormat(languageTag, {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).format(stars);
}

/** The numbers of the rating, ready to show. */
export function googleRatingView(rating: GoogleRating, locale: Locale): GoogleRatingView {
  const tag = localeSettings[locale].languageTag;
  return {
    stars: formatScore(rating.stars, tag),
    count: new Intl.NumberFormat(tag).format(rating.reviewCount),
    fillPercent: (rating.stars / GOOGLE_RATING_MAX_STARS) * PERCENT,
  };
}
