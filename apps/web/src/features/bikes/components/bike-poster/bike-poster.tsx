import { Link } from '~/i18n/navigation';
import type { PosterView } from '../bike-list-page/poster-views';
import { PosterBike } from '../poster-bike/poster-bike';
import tokens from '../poster-board/poster-tokens.module.css';
import { PosterWord } from '../poster-word/poster-word';
import { WallCalendar } from '../wall-calendar/wall-calendar';
import { WorkshopSign } from '../workshop-sign/workshop-sign';
import styles from './bike-poster.module.css';

export interface BikePosterProps {
  poster: PosterView;
  /** Open, on a wide screen: the wide poster with everything on it. Elsewhere it changes nothing. */
  open: boolean;
  /** The page's first poster: its photo is the LCP. */
  priority: boolean;
  onOpen: () => void;
}

/**
 * One bike's poster: its name in giant letters behind it, today's status, the price and what a
 * rider asks first. A bike that cannot be rented today fades, under a calendar with the day it is
 * back or the workshop's sign, or under nothing when a guest is late with it. The words are the
 * same for every bike; CSS sets the three layouts.
 */
export function BikePoster({ poster, open, priority, onOpen }: BikePosterProps) {
  const { mark } = poster;
  return (
    <article
      className={`${tokens.palette} ${styles.poster}`}
      data-palette={poster.palette}
      data-gone={poster.gone ? 'true' : undefined}
      data-open={open ? 'true' : undefined}
    >
      <PosterWord word={poster.word} />
      <PosterBike photo={poster.photo} box={poster.box} priority={priority} />
      {mark?.kind === 'calendar' && <WallCalendar {...mark} />}
      {mark?.kind === 'sign' && <WorkshopSign label={mark.label} />}
      <div className={styles.info}>
        <div className={styles.lead}>
          <h2 className={styles.name}>{poster.name}</h2>
          <p className={styles.status}>{poster.status}</p>
          <p className={styles.price}>
            <b className={styles.amount}>{poster.price}</b>{' '}
            <span className={styles.per}>
              {poster.perDay}
              <span className={styles.week}>{poster.perWeek}</span>
            </span>
          </p>
        </div>
        <ul role="list" className={styles.facts}>
          {poster.facts.map((fact) => (
            <li key={fact}>{fact}</li>
          ))}
        </ul>
        <Link href={poster.href} className={styles.see}>
          {poster.see}
          <svg viewBox="0 0 24 24" className={styles.arrow} aria-hidden="true" focusable="false">
            <path d="M5 12h14M13 6l6 6-6 6" />
          </svg>
        </Link>
      </div>
      <button type="button" className={styles.opener} aria-label={poster.open} onClick={onOpen} />
    </article>
  );
}
