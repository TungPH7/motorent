'use client';

import Image from 'next/image';
import { useId } from 'react';
import { LivingPhoto } from '~/components/bikes/living-photo/living-photo';
import { ROUTES } from '~/config/routes';
import { Link } from '~/i18n/navigation';
import { IslandThumb } from '../island-thumb/island-thumb';
import styles from './island-section.module.css';
import {
  bikeBoxStyle,
  useIslandSection,
  type IslandBikes,
  type IslandLabels,
} from './use-island-section';

/**
 * The images' widths at each layout (island-section.module.css): the island (a quarter wider than
 * the stage on a phone; the stage alone from 48rem, beside the copy from 64rem), and the bike
 * (--island-bike-width of the island).
 */
const ISLAND_SIZES =
  '(min-width: 90rem) 52rem, (min-width: 64rem) 58vw, (min-width: 48rem) 90vw, 120vw';
const BIKE_SIZES =
  '(min-width: 90rem) 31rem, (min-width: 64rem) 35vw, (min-width: 48rem) 54vw, 72vw';

/** A map pin over the landmark's name, as on the approved board. */
const PIN_PATH =
  'M12 2a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5z';
const CHECK_PATH = 'M5 12l5 5L20 7';
const PREVIOUS_PATH = 'M15 6l-6 6 6 6';
const NEXT_PATH = 'M9 6l6 6-6 6';
/** A mouse pointer, beside the hint for a mouse. */
const POINTER_PATH = 'M4 4l7 17 2.5-7.5L21 11z';

export interface IslandSectionViewProps {
  bikes: IslandBikes;
  labels: IslandLabels;
}

/**
 * The sky panel: the title and lead, the list of bikes (a chip strip on a phone) and the links on
 * one side; on the other the stage, where the chosen bike stands on its island with its place (and
 * today's status when it is not free), and under it the hint and previous / next. The islands falling away are hidden from
 * screen readers and the keyboard; a live region says which bike came.
 */
export function IslandSectionView({ bikes, labels }: IslandSectionViewProps) {
  const view = useIslandSection(bikes);
  const id = useId();
  const titleId = `${id}-title`;
  return (
    <section className={styles.section} aria-labelledby={titleId}>
      <div className={styles.sky} aria-hidden="true">
        <span className={styles.cloud} />
        <span className={styles.cloud} />
        <span className={styles.cloud} />
      </div>
      <div className={styles.copy}>
        <p className={styles.eyebrow}>{labels.eyebrow}</p>
        <h2 id={titleId} className={styles.title}>
          {labels.title}
        </h2>
        <p className={styles.lead}>
          <span data-pointer="fine">{labels.lead}</span>
          <span data-pointer="coarse">{labels.leadTouch}</span>
        </p>
        <ul role="list" className={styles.list} aria-label={labels.list}>
          {bikes.map((bike, index) => {
            const current = index === view.current;
            return (
              <li key={bike.slug}>
                <button
                  type="button"
                  className={styles.choice}
                  aria-current={current ? 'true' : undefined}
                  aria-labelledby={`${id}-${index}-name`}
                  aria-describedby={`${id}-${index}-detail`}
                  onClick={() => view.select(index)}
                >
                  <IslandThumb photo={bike.photo} island={bike.island} />
                  <span className={styles.words}>
                    <span id={`${id}-${index}-name`} className={styles.name}>
                      <span>{bike.nameLines.make}</span>
                      {bike.nameLines.model !== null && (
                        <>
                          {' '}
                          <span>{bike.nameLines.model}</span>
                        </>
                      )}
                    </span>
                    <span id={`${id}-${index}-detail`} className={styles.detail}>
                      {bike.detail}
                    </span>
                  </span>
                  <svg
                    className={styles.mark}
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                    focusable="false"
                  >
                    <path d={current ? CHECK_PATH : NEXT_PATH} />
                  </svg>
                </button>
              </li>
            );
          })}
        </ul>
        <div className={styles.actions}>
          <Link href={ROUTES.bikes} className={styles.primary}>
            {labels.seeBikes}
          </Link>
          <Link href={ROUTES.prices} className={styles.secondary}>
            {labels.seePrices}
          </Link>
        </div>
      </div>
      <div className={styles.scene}>
        <div key={view.bike.slug} className={styles.tags}>
          {view.bike.place && (
            <p className={styles.tag} data-landmark="">
              <svg className={styles.pin} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                <path d={PIN_PATH} />
              </svg>
              {view.bike.place}
            </p>
          )}
          {view.bike.status && (
            <p className={styles.tag} data-tone={view.bike.status.tone}>
              <span className={styles.dot} aria-hidden="true" />
              {view.bike.status.text}
            </p>
          )}
        </div>
        <div className={styles.stage}>
          {view.islands.map(({ bike, place, motion }) => (
            <div
              key={bike.slug}
              className={styles.island}
              data-island={bike.island ? 'image' : 'sky'}
              data-current={place === 'shown' ? '' : undefined}
              data-motion={motion}
              aria-hidden={place === 'shown' ? undefined : 'true'}
              inert={place !== 'shown'}
            >
              <div className={styles.float}>
                {bike.island && (
                  <Image
                    src={bike.island.src}
                    alt=""
                    fill
                    sizes={ISLAND_SIZES}
                    className={styles.islandPhoto}
                  />
                )}
                <div className={styles.bike} style={bikeBoxStyle(bike.photo.ratio)}>
                  <LivingPhoto
                    key={bike.slug}
                    src={bike.photo.src}
                    depthSrc={bike.photo.depthSrc}
                    alt={bike.name}
                    sizes={BIKE_SIZES}
                    priority={false}
                    cutout
                    still={place !== 'shown'}
                    onLivingChange={place === 'shown' ? view.setMoving : undefined}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
        <div className={styles.under}>
          <p className={styles.hint} data-hint={view.moving ? 'on' : 'off'}>
            <span data-pointer="fine">
              <svg
                className={styles.pointer}
                viewBox="0 0 24 24"
                aria-hidden="true"
                focusable="false"
              >
                <path d={POINTER_PATH} />
              </svg>
              <span>{labels.hint}</span>
            </span>
            <span data-pointer="coarse">
              <span>{labels.hintTouch}</span>
            </span>
          </p>
          {bikes.length > 1 && (
            <div className={styles.controls}>
              {/* A screen reader hears the change (below) and has the list: the digits are for the eye. */}
              <p className={styles.counter} data-counter="" aria-hidden="true">
                {view.bike.counter}
              </p>
              <button
                type="button"
                className={styles.previous}
                aria-label={labels.previous}
                onClick={view.previous}
              >
                <svg
                  className={styles.arrow}
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                  focusable="false"
                >
                  <path d={PREVIOUS_PATH} />
                </svg>
              </button>
              <button
                type="button"
                className={styles.next}
                aria-label={labels.next}
                onClick={view.next}
              >
                <svg
                  className={styles.arrow}
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                  focusable="false"
                >
                  <path d={NEXT_PATH} />
                </svg>
              </button>
            </div>
          )}
        </div>
        <p className={styles.visuallyHidden} aria-live="polite">
          {view.announcement}
        </p>
      </div>
    </section>
  );
}
