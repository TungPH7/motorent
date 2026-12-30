import { useId } from 'react';
import { BikeCutout } from '~/components/bikes/bike-cutout/bike-cutout';
import { ROUTES } from '~/config/routes';
import { Link } from '~/i18n/navigation';
import { Headline } from '../paper/headline';
import { HEADLINE_PLACES } from '../paper/headline-places';
import print from '../paper/paper-type.module.css';
import styles from './bike-ad.module.css';
import { useBikeAd, type BikeAdProps } from './use-bike-ad';

export type { BikeAdProps };

/** A photo is wider than the bike in it. */
const BIKE_SIZES = '(min-width: 64rem) 18rem, 9rem';
const ARROW = 'M5 12h14M13 6l6 6-6 6';

/**
 * The shop's own advertisement, as small papers print them: three of its models with their price
 * for a day. A phone writes the names short, and says once that the prices are for a day.
 */
export function BikeAd(props: BikeAdProps) {
  const titleId = useId();
  const { title, delivery, perDay, see, bikes } = useBikeAd(props);
  if (bikes.length === 0) return null;
  return (
    <section aria-labelledby={titleId} className={styles.ad}>
      <div className={styles.words}>
        <Headline
          as="h2"
          id={titleId}
          title={title}
          place={HEADLINE_PLACES.ad}
          className={styles.title}
        />
        <p className={`${print.text} ${styles.text}`}>
          {delivery} <span className={styles.phone}>{perDay}</span>
        </p>
      </div>
      <ul role="list" className={styles.bikes}>
        {bikes.map((bike) => (
          <li key={bike.slug} className={styles.model}>
            <Link href={bike.href} className={`${print.link} ${styles.bike}`}>
              {bike.photo && (
                <span className={styles.stand}>
                  <BikeCutout photo={bike.photo} box={bike.box} sizes={BIKE_SIZES} />
                </span>
              )}
              <span className={styles.name}>
                <span className={styles.wide}>{bike.name}</span>
                <span className={styles.phone}>{bike.shortName}</span>
              </span>{' '}
              <span className={styles.price}>
                <span className={styles.wide}>{bike.pricePerDay}</span>
                <span className={styles.phone}>{bike.price}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <Link href={ROUTES.bikes} className={styles.button}>
        {see}
        <svg className={styles.arrow} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <path d={ARROW} />
        </svg>
      </Link>
    </section>
  );
}
