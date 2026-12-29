'use client';

import { useId, type CSSProperties } from 'react';
// The posters' parts, which the bikes page shares, come before this page's own: Next cuts the
// stylesheets by the order of the imports (next.config.ts, scripts/check-stylesheets.mjs).
import palette from '../poster-board/poster-tokens.module.css';
import { LivingPosterBike } from '../poster-bike/living-poster-bike';
import { PosterWord } from '../poster-word/poster-word';
import { WallCalendar } from '../wall-calendar/wall-calendar';
import { WorkshopSign } from '../workshop-sign/workshop-sign';
import { PaintCard } from '../paint-card/paint-card';
import { OnlyBike } from '../paint-card/only-bike';
import { AskButton } from '../ask-button/ask-button';
import { BikeOutline } from '../bike-outline/bike-outline';
import tokens from './stage-tokens.module.css';
import type { StageView } from './stage-view';
import styles from './unit-stage.module.css';
import { useUnitStage } from './use-unit-stage';

/** The photo is wider than the bike in it: half a wide screen, a whole phone. */
const PHOTO_SIZES = '(min-width: 80rem) 52vw, (min-width: 37.5rem) 36rem, 100vw';

/**
 * The top of a model's page: its poster, the paint card where a guest picks one of the shop's real
 * bikes, and the button that asks for that very bike. The poster, the line under the name, the
 * button and its message always speak of the same bike. A bike that is away fades but keeps its
 * colour, under a calendar or the workshop's sign.
 */
export function UnitStage({ view }: { view: StageView }) {
  const { bikes, unit, current, face, kind, said, choose, near } = useUnitStage(view);
  const nameId = useId();
  if (!face) return null;
  const { mark } = face;
  return (
    <section
      aria-labelledby={nameId}
      className={`${palette.palette} ${tokens.stage} ${styles.stage}`}
      style={{ '--stage-rows': view.units.length } as CSSProperties}
      data-palette={view.palette}
      data-bikes={kind}
      data-gone={face.gone ? 'true' : undefined}
      data-marked={mark ? 'true' : undefined}
      // The posters' own switch between a wide and a narrow one: this is never narrow.
      data-open="true"
    >
      <PosterWord word={view.word} />
      {bikes.map(({ bike, photo, shown }) => (
        // One living photo a page (one WebGL context): the bike on show.
        <LivingPosterBike
          key={photo.src}
          photo={photo}
          box={bike.box}
          alt={bike.picture}
          sizes={PHOTO_SIZES}
          hidden={!shown}
        />
      ))}
      {unit?.outline && view.shape && (
        <BikeOutline
          {...view.shape}
          color={unit.color}
          label={unit.outline}
          tag={view.noPhoto}
          gone={unit.gone}
        />
      )}
      {mark?.kind === 'calendar' && <WallCalendar {...mark} />}
      {mark?.kind === 'sign' && <WorkshopSign label={mark.label} />}
      <div className={styles.head}>
        <h1 id={nameId} className={styles.name}>
          {view.name}
        </h1>
        <p className={styles.line} data-line="">
          {face.line}
        </p>
      </div>
      {unit && (
        <div className={styles.card}>
          {kind === 'one' ? (
            <OnlyBike unit={unit} />
          ) : (
            <PaintCard
              title={view.title}
              count={view.count}
              units={view.units}
              current={current}
              fold={view.fold}
              onChoose={choose}
              onNear={near}
            />
          )}
        </div>
      )}
      <p className={styles.price}>
        <b className={styles.amount}>{view.price}</b>{' '}
        <span className={styles.per}>{view.perDay}</span>
      </p>
      {view.contact && (
        <AskButton
          label={face.ask}
          href={face.href}
          contact={view.contact}
          className={styles.ask}
        />
      )}
      <p role="status" className={styles.said}>
        {said}
      </p>
    </section>
  );
}
