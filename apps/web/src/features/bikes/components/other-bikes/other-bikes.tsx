import { Link } from '~/i18n/navigation';
import posterTokens from '../poster-board/poster-tokens.module.css';
import { PosterBike } from '../poster-bike/poster-bike';
import { PosterWord } from '../poster-word/poster-word';
import { BikeOutline } from '../bike-outline/bike-outline';
import styles from './other-bikes.module.css';
import { useOtherBikes, type OtherBikesProps } from './use-other-bikes';

/** The photo is wider than the bike in it (poster-tokens.module.css). */
const PHOTO_SIZES = '(min-width: 80rem) 21rem, 15rem';

/**
 * The shop's other models at the foot of a model's page, each a small poster in its own colour that
 * leads to its page. One that cannot be rented today is faded, and says why.
 */
export function OtherBikes(props: OtherBikesProps) {
  const { label, bikes } = useOtherBikes(props);
  if (bikes.length === 0) return null;
  return (
    <section aria-label={label} className={styles.others}>
      {bikes.map((bike) => (
        <Link
          key={bike.slug}
          href={bike.href}
          className={`${posterTokens.palette} ${posterTokens.small} ${styles.other}`}
          data-palette={bike.palette}
          data-gone={bike.gone ? 'true' : undefined}
          // The posters' own switch between a wide and a narrow one: this is never narrow.
          data-open="true"
        >
          <PosterWord word={bike.word} />
          {bike.photo && (
            <PosterBike photo={bike.photo} box={bike.box} sizes={PHOTO_SIZES} priority={false} />
          )}
          <BikeOutline outlines={bike.outlines} unit={bike.unit} />
          <span className={styles.words}>
            <span className={styles.name}>{bike.name}</span> <br />
            {bike.away !== null && (
              <>
                <span className={styles.line}>{bike.away}</span> <br />
              </>
            )}
            <span className={styles.line}>{bike.price}</span>
          </span>
        </Link>
      ))}
    </section>
  );
}
