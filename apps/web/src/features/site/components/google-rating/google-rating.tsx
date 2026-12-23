import type { GoogleRating as GoogleRatingValue } from '@motorent/contracts/settings';
import { useTranslations } from 'next-intl';
import type { CSSProperties } from 'react';
import type { Locale } from '~/config/i18n';
import page from '~/styles/page.module.css';
import styles from './google-rating.module.css';
import { GOOGLE_RATING_MAX_STARS, useGoogleRating } from './use-google-rating';

/** A five-pointed star on a 24 by 24 grid. */
const STAR_PATH =
  'M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01z';

const STAR_SLOTS = Array.from({ length: GOOGLE_RATING_MAX_STARS }, (_, index) => index);

function Stars({ role }: { role: 'stars-base' | 'stars-fill' }) {
  return (
    <span data-role={role} className={role === 'stars-fill' ? styles.fill : styles.row}>
      {STAR_SLOTS.map((slot) => (
        <svg key={slot} className={styles.star} viewBox="0 0 24 24" focusable="false">
          <path d={STAR_PATH} />
        </svg>
      ))}
    </span>
  );
}

export interface GoogleRatingProps {
  rating: GoogleRatingValue;
  /** The shop's review page on Google; empty means no link. */
  reviewUrl: string;
  locale: Locale;
}

/** The shop's score on Google: the number, five stars filled by it, and the review count. */
export function GoogleRating({ rating, reviewUrl, locale }: GoogleRatingProps) {
  const t = useTranslations('home');
  const { stars, count, fillPercent } = useGoogleRating(rating, locale);
  const fillStyle = { '--rating-fill': `${fillPercent}%` } as CSSProperties;
  return (
    <section aria-labelledby="home-rating" className={`${page.container} ${styles.section}`}>
      <h2 id="home-rating" className={page.heading}>
        {t('ratingHeading')}
      </h2>
      <div className={styles.summary}>
        <span className={styles.score} aria-hidden="true">
          {stars}
        </span>
        <span data-role="stars" aria-hidden="true" className={styles.stars} style={fillStyle}>
          <Stars role="stars-base" />
          <Stars role="stars-fill" />
        </span>
        <span className={styles.visuallyHidden}>{t('ratingValue', { stars })}</span>
        <span className={styles.count}>
          {t('ratingCount', { count: rating.reviewCount, label: count })}
        </span>
      </div>
      {reviewUrl !== '' && (
        <a href={reviewUrl} target="_blank" rel="noopener" className={page.textLink}>
          {t('ratingLink')}
        </a>
      )}
    </section>
  );
}
