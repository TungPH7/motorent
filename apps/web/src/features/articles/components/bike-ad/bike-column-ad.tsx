import { useId } from 'react';
import { BikeCutout } from '~/components/bikes/bike-cutout/bike-cutout';
import { Link } from '~/i18n/navigation';
import { Headline } from '../paper/headline';
import { HEADLINE_PLACES } from '../paper/headline-places';
import print from '../paper/paper-type.module.css';
import styles from './bike-column-ad.module.css';
import { useBikeAd, type BikeAdProps } from './use-bike-ad';

/** A photo is wider than the bike in it. */
const BIKE_SIZES = '7rem';

/** The shop's advertisement as wide as a column, beside a guide: a line for each bike. */
export function BikeColumnAd(props: BikeAdProps) {
  const titleId = useId();
  const { title, bikes } = useBikeAd(props);
  if (bikes.length === 0) return null;
  return (
    <section aria-labelledby={titleId} className={styles.ad}>
      <Headline
        as="h2"
        id={titleId}
        title={title}
        place={HEADLINE_PLACES.columnAd}
        className={styles.title}
      />
      <ul role="list" className={styles.bikes}>
        {bikes.map((bike) => (
          <li key={bike.slug} className={styles.line}>
            <Link href={bike.href} className={`${print.link} ${styles.bike}`}>
              {bike.photo && (
                <span className={styles.stand}>
                  <BikeCutout photo={bike.photo} box={bike.box} sizes={BIKE_SIZES} />
                </span>
              )}
              <span>
                <span className={styles.name}>{bike.name}</span>{' '}
                <span className={print.meta}>{bike.pricePerDay}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
