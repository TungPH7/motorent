'use client';

import Image from 'next/image';
import { GOOGLE_RATING_MAX_STARS } from '~/lib/format/google-rating';
import { storyObjectHref, type StoryObjectId } from '~/lib/story/story-object-ids';
import styles from './shop-door-rating.module.css';
import { useRatingCount, type RatingCount } from './use-rating-count';
import { useShopDoorRatingView, type ShopDoorRatingProps } from './use-shop-door-rating-view';

/** The drawing boxes of the sprite's objects. */
const CORD_BOX = '0 0 92 26';
const HANDLE_BOX = '0 0 12 150';
const ARROW_BOX = '0 0 24 24';
/** The row of stars: each in its 24-unit box, this far from the next. */
const STAR_SIZE = 24;
const STAR_PITCH = 26;
const STARS_BOX = `0 0 ${STAR_PITCH * GOOGLE_RATING_MAX_STARS - (STAR_PITCH - STAR_SIZE)} ${STAR_SIZE}`;
const STAR_SLOTS = Array.from({ length: GOOGLE_RATING_MAX_STARS }, (_, index) => index);

/** The bike's box, 64 % of the glass (shop-door-rating.module.css): 255 px wide, 150 on a phone. */
const BIKE_SIZES = '(min-width: 64rem) 16rem, 10rem';

/** The score, counting up: a component of its own, so only it renders while it counts. */
function Score(props: RatingCount) {
  return (
    <span className={styles.score} data-score="">
      {useRatingCount(props)}
    </span>
  );
}

/**
 * Frame 8, the Google rating on the shop's door (spec §5.4 row 8, board StoryC): the words and the
 * button to the reviews; beside them (between them on a phone) the shop's door under its awning,
 * a bike behind the glass, the name in neon and the round decal with the score. The decal carries
 * the claim, so it is an image that says it in one sentence, its print for the eye only; the rest
 * of the door is decoration.
 */
export function ShopDoorRating({
  spriteUrl,
  ...props
}: ShopDoorRatingProps & { spriteUrl: string }) {
  const { title, lead, reviews, neon, decal, sign, bike } = props;
  const { titleId, decalRef, decalReveal, signRef, signReveal, neonStyle, starsStyle } =
    useShopDoorRatingView(props);
  const object = (id: StoryObjectId) => storyObjectHref(spriteUrl, id);
  const stars = (className: string | undefined) => (
    <svg className={className} viewBox={STARS_BOX} focusable="false">
      {STAR_SLOTS.map((slot) => (
        <use
          key={slot}
          href={object('star')}
          x={slot * STAR_PITCH}
          width={STAR_SIZE}
          height={STAR_SIZE}
        />
      ))}
    </svg>
  );

  return (
    <section className={styles.frame} aria-labelledby={titleId}>
      <div className={styles.wall}>
        <div className={styles.head}>
          <h2 id={titleId} className={styles.title}>
            {title}
          </h2>
          <p className={styles.lead}>{lead}</p>
        </div>
        <div className={styles.entrance}>
          <div className={styles.awning} aria-hidden="true">
            <span className={styles.canopy} />
            <span className={styles.scallops} />
          </div>
          <div className={styles.door}>
            <div className={styles.glass}>
              <div className={styles.inside} aria-hidden="true">
                {bike && (
                  <span className={styles.bike} data-bike-behind="">
                    <Image
                      src={bike.src}
                      alt=""
                      fill
                      loading="lazy"
                      sizes={BIKE_SIZES}
                      className={styles.bikePhoto}
                    />
                  </span>
                )}
                <span className={styles.shade} />
                <span className={`${styles.reflection} ${styles.reflectionWide}`} />
                <span className={`${styles.reflection} ${styles.reflectionNarrow}`} />
              </div>
              <div className={styles.neon} aria-hidden="true" data-neon="">
                {neon.name !== '' && (
                  <span className={styles.neonName} style={neonStyle} data-neon-name="">
                    {neon.name}
                  </span>
                )}
                <span className={styles.neonTrade}>{neon.trade}</span>
              </div>
              <div
                ref={decalRef}
                className={styles.decal}
                role="img"
                aria-label={decal.label}
                data-reveal={decalReveal}
              >
                <span className={styles.print} aria-hidden="true">
                  <span className={styles.ratedOn}>{decal.ratedOn}</span>
                  <span className={styles.brand} translate="no">
                    {decal.brand}
                  </span>
                  <Score stars={decal.stars} languageTag={decal.languageTag} reveal={decalReveal} />
                  <span className={styles.stars} style={starsStyle} data-stars="">
                    {stars(styles.starsRow)}
                    {stars(`${styles.starsRow} ${styles.starsFill}`)}
                  </span>
                  <span className={styles.count}>{decal.count}</span>
                </span>
              </div>
            </div>
            <div
              ref={signRef}
              className={styles.sign}
              aria-hidden="true"
              data-reveal={signReveal}
              data-sign=""
            >
              <svg className={styles.cord} viewBox={CORD_BOX} focusable="false">
                <use href={object('sign-cord')} />
              </svg>
              <span className={styles.plate}>
                <span className={styles.open}>{sign.open}</span>
                <span className={styles.openVi} lang="vi" translate="no">
                  {sign.openVi}
                </span>
              </span>
            </div>
            <svg
              className={styles.handle}
              viewBox={HANDLE_BOX}
              aria-hidden="true"
              focusable="false"
            >
              <use href={object('door-handle')} />
            </svg>
          </div>
        </div>
        {reviews && (
          <a className={styles.reviews} href={reviews.href} target="_blank" rel="noopener">
            {reviews.label}
            <svg className={styles.arrow} viewBox={ARROW_BOX} aria-hidden="true" focusable="false">
              <use href={object('arrow')} />
            </svg>
          </a>
        )}
      </div>
    </section>
  );
}
