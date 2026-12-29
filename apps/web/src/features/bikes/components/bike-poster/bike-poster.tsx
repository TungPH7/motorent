import { Link } from '~/i18n/navigation';
import type { PosterView } from '../bike-list-page/poster-views';
// The parts a model's page shares come before this page's own: Next cuts the stylesheets by the
// order of the imports (next.config.ts, scripts/check-stylesheets.mjs).
import tokens from '../poster-board/poster-tokens.module.css';
import { PosterBike } from '../poster-bike/poster-bike';
import { PosterWord } from '../poster-word/poster-word';
import { BikeOutline } from '../bike-outline/bike-outline';
import { WallCalendar } from '../wall-calendar/wall-calendar';
import { WorkshopSign } from '../workshop-sign/workshop-sign';
import { PaintChips } from '../paint-chips/paint-chips';
import styles from './bike-poster.module.css';
import { useBikePoster } from './use-bike-poster';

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
 * back or the workshop's sign, or under nothing when a guest is late with it. Paint chips, one for
 * each bike of the model the shop has, change the bike in the poster. The words are the same for
 * every layout; CSS sets the three.
 */
export function BikePoster({ poster, open, priority, onOpen }: BikePosterProps) {
  const { bikes, unit, first, current, chosen, mark, choose, near } = useBikePoster(poster);
  return (
    <article
      className={`${tokens.palette} ${styles.poster}`}
      data-palette={poster.palette}
      data-gone={poster.gone ? 'true' : undefined}
      // Room for a calendar or a sign. A poster that starts with one keeps the room, so its bikes
      // stand in one place whatever the chosen one says; another makes it when a mark hangs.
      data-marked={poster.mark || mark ? 'true' : undefined}
      data-open={open ? 'true' : undefined}
      data-units={unit ? 'true' : undefined}
    >
      <PosterWord word={poster.word} />
      {bikes.map(({ bike, photo, shown, called }) => (
        <PosterBike
          key={photo.src}
          photo={photo}
          box={bike.box}
          hidden={!shown}
          eager={called}
          priority={priority && !called}
        />
      ))}
      <BikeOutline outlines={poster.outlines} unit={unit} />
      {mark?.kind === 'calendar' && <WallCalendar {...mark} />}
      {mark?.kind === 'sign' && <WorkshopSign label={mark.label} />}
      <div className={styles.info}>
        <div className={styles.lead}>
          <h2 className={styles.name}>{poster.name}</h2>
          <p className={styles.status}>{poster.status}</p>
          {unit && <p className={styles.unit}>{unit.line}</p>}
          <p className={styles.price}>
            <b className={styles.amount}>{poster.price}</b>{' '}
            <span className={styles.per}>
              {poster.perDay}
              <span className={styles.week}>{poster.perWeek}</span>
            </span>
          </p>
        </div>
        {unit && (
          <div className={styles.chips}>
            <PaintChips
              label={poster.unitsLabel}
              units={poster.units}
              first={first}
              current={current}
              chosen={chosen}
              more={poster.more}
              href={poster.href}
              onChoose={choose}
              onNear={near}
            />
          </div>
        )}
        <ul role="list" className={styles.facts}>
          {poster.facts.map((fact) => (
            <li key={fact}>{fact}</li>
          ))}
        </ul>
        <Link
          href={chosen === null || !unit ? poster.href : unit.href}
          className={styles.see}
          data-see=""
        >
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
