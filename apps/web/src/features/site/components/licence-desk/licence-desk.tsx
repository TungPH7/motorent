'use client';

import { STAMP_RING_LENGTH, STAMP_RING_PATH } from '~/lib/story/stamp-ring';
import { storyObjectHref, type StoryObjectId } from '~/lib/story/story-object-ids';
import { StampInkFilter } from '../home-story/stamp-ink-filter';
import styles from './licence-desk.module.css';
import {
  NO_STAMP_PHONE,
  NO_STAMP_WIDE,
  useLicenceDeskView,
  type BoxStamp,
  type LicenceDeskProps,
  type PermitCaption,
} from './use-licence-desk-view';

/** The drawing boxes: the round stamp's and those of the sprite's objects. */
const RING_STAMP_BOX = '0 0 200 200';
const EMBLEM_BOX = '0 0 64 64';
const BIKE_BOX = '0 0 42 24';
const LOOP_BOX = '0 0 64 44';
/** The stamps' lettering: weights, letter spacings, and the sizes no language changes. */
const RING_WEIGHT = 850;
const STAMP_WEIGHT = 900;
const RING_TEXT = { size: 15, spacing: 2.2 } as const;
const YEAR_TEXT = { size: 28, spacing: 1 } as const;
const OK_WORD_SPACING = 2;
/** The seeds of the two stamps' inks, so their specks differ. */
const OK_INK_SEED = 7;
const NO_INK_SEED = 11;

/** A permit's cover, as the real booklet prints it. */
interface Cover {
  convention: string;
  year: string;
  className: string | undefined;
}

/**
 * Frame 7, the licence desk (spec §5.4 row 7, board StoryB): the sentences about the licence each
 * model needs and the permit a visitor carries with it; beside them (below them on a phone) the
 * desk: the 1968 permit with its green stamp, the visitor's own licence with its class circled in
 * red, and the 1949 permit stamped in red. The booklets and the card are for the eye only; the two
 * stamps carry a claim, so each is an image that says it, in a figure with its permit's caption.
 */
export function LicenceDesk({ spriteUrl, ...props }: LicenceDeskProps & { spriteUrl: string }) {
  const { title, lead, carry, card, cardClass, booklet, captions, stamps } = props;
  const { ids, stampRef, reveal, sizes } = useLicenceDeskView(props);
  const object = (id: StoryObjectId) => storyObjectHref(spriteUrl, id);

  const cover = ({ convention, year, className }: Cover) => (
    <div
      className={`${styles.booklet} ${className}`}
      lang="en"
      translate="no"
      aria-hidden="true"
      data-booklet=""
    >
      <span className={`${styles.print} ${styles.convention}`}>{convention}</span>
      <svg className={styles.emblem} viewBox={EMBLEM_BOX} focusable="false">
        <use href={object('idp-emblem')} />
      </svg>
      <span className={styles.bookletTitle}>{booklet.title}</span>
      <span className={styles.print} lang="fr">
        {booklet.titleFr}
      </span>
      <span className={styles.year}>{year}</span>
    </div>
  );
  const caption = ({ permit, short, note }: PermitCaption, className: string | undefined) => (
    <figcaption className={`${styles.caption} ${className}`}>
      <span className={styles.permit} data-permit="">
        {permit}
      </span>
      <span className={styles.permitShort} data-permit-short="">
        {short}
      </span>{' '}
      <span className={styles.note}>{note}</span>
    </figcaption>
  );
  /** The box stamp, drawn for one of its two frames; the stylesheet shows the screen's own. */
  const boxStamp = (
    { width, top: { spacing: topSpacing }, bottom: { spacing: bottomSpacing } }: BoxStamp,
    { top, bottom }: { top: number; bottom: number },
    inkId: string,
    className: string | undefined,
  ) => (
    <svg
      className={`${styles.stamp} ${className}`}
      viewBox={`0 0 ${width} 94`}
      aria-hidden="true"
      focusable="false"
      data-box-stamp={width}
    >
      <defs>
        <StampInkFilter id={inkId} seed={NO_INK_SEED} />
      </defs>
      <rect
        className={styles.stampBack}
        x="3"
        y="3"
        width={width - 6}
        height="88"
        rx="6"
        data-stamp-back=""
      />
      <g className={styles.ink} filter={`url(#${inkId})`}>
        <rect x="3" y="3" width={width - 6} height="88" rx="6" strokeWidth="5" />
        <rect x="11" y="11" width={width - 22} height="72" rx="3" strokeWidth="2" />
        <text
          className={styles.inkText}
          x={width / 2}
          y="42"
          textAnchor="middle"
          fontSize={top}
          fontWeight={STAMP_WEIGHT}
          letterSpacing={topSpacing}
        >
          {stamps.no.lines[0]}
        </text>
        <text
          className={styles.inkText}
          x={width / 2}
          y="72"
          textAnchor="middle"
          fontSize={bottom}
          fontWeight={STAMP_WEIGHT}
          letterSpacing={bottomSpacing}
        >
          {stamps.no.lines[1]}
        </text>
      </g>
    </svg>
  );

  return (
    <section className={styles.frame} aria-labelledby={ids.title}>
      <div className={styles.panel}>
        <div className={styles.head}>
          <h2 id={ids.title} className={styles.title}>
            {title}
          </h2>
          <p className={styles.lead}>{lead}</p>
          <p className={styles.carry}>{carry}</p>
        </div>
        <div className={styles.desk}>
          <figure className={styles.permitGroup}>
            {cover({
              convention: booklet.convention1968,
              year: booklet.year1968,
              className: styles.current,
            })}
            <div
              ref={stampRef}
              className={`${styles.stampBox} ${styles.accepted}`}
              data-reveal={reveal}
            >
              <svg
                className={styles.stamp}
                viewBox={RING_STAMP_BOX}
                role="img"
                aria-label={stamps.ok.label}
              >
                <defs>
                  <StampInkFilter id={ids.okInk} seed={OK_INK_SEED} />
                  <path id={ids.ring} d={STAMP_RING_PATH} />
                </defs>
                <circle className={styles.stampBack} cx="100" cy="100" r="96" data-stamp-back="" />
                <g className={styles.ink} filter={`url(#${ids.okInk})`}>
                  <circle cx="100" cy="100" r="92" strokeWidth="5" />
                  <circle cx="100" cy="100" r="82" strokeWidth="2" />
                  <circle cx="100" cy="100" r="56" strokeWidth="2" />
                  <text
                    className={styles.inkText}
                    fontSize={RING_TEXT.size}
                    fontWeight={RING_WEIGHT}
                    letterSpacing={RING_TEXT.spacing}
                  >
                    <textPath href={`#${ids.ring}`} textLength={STAMP_RING_LENGTH}>
                      {stamps.ok.ring}
                    </textPath>
                  </text>
                  <text
                    className={styles.inkText}
                    x="100"
                    y="98"
                    textAnchor="middle"
                    fontSize={YEAR_TEXT.size}
                    fontWeight={STAMP_WEIGHT}
                    letterSpacing={YEAR_TEXT.spacing}
                  >
                    {stamps.ok.year}
                  </text>
                  <text
                    className={styles.inkText}
                    x="100"
                    y="120"
                    textAnchor="middle"
                    fontSize={sizes.okWord}
                    fontWeight={STAMP_WEIGHT}
                    letterSpacing={OK_WORD_SPACING}
                  >
                    {stamps.ok.word}
                  </text>
                </g>
              </svg>
            </div>
            {caption(captions.ok, styles.captionOk)}
          </figure>
          <div className={styles.card} aria-hidden="true" data-licence-card="">
            <span className={styles.cardTitle}>{card}</span>
            <span className={styles.cardPhoto} />
            <span className={styles.cardLines}>
              <span className={styles.cardLine} />
              <span className={styles.cardLine} />
              <span className={styles.cardLine} />
              <span className={styles.cardLine} />
            </span>
            <span className={styles.cardFoot}>
              <svg className={styles.cardBike} viewBox={BIKE_BOX} focusable="false">
                <use href={object('licence-bike')} />
              </svg>
              {cardClass && (
                <span className={styles.cardClass} data-licence-class="">
                  {cardClass}
                  <svg className={styles.loop} viewBox={LOOP_BOX} focusable="false">
                    <use href={object('marker-loop')} />
                  </svg>
                </span>
              )}
              <span className={styles.cardLine} />
            </span>
          </div>
          <figure className={styles.permitGroup}>
            {cover({
              convention: booklet.convention1949,
              year: booklet.year1949,
              className: styles.old,
            })}
            <div
              className={`${styles.stampBox} ${styles.refused}`}
              role="img"
              aria-label={stamps.no.label}
              data-reveal={reveal}
            >
              {boxStamp(NO_STAMP_WIDE, sizes.no, ids.noInk, styles.stampWide)}
              {boxStamp(NO_STAMP_PHONE, sizes.noPhone, ids.noInkPhone, styles.stampPhone)}
            </div>
            {caption(captions.no, styles.captionNo)}
          </figure>
        </div>
      </div>
    </section>
  );
}
