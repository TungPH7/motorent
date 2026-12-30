import { BikeCutout } from '~/components/bikes/bike-cutout/bike-cutout';
import { Link } from '~/i18n/navigation';
import type { MaskBox } from '~/lib/photos/mask-box';
import type { ModelPhoto } from '~/lib/photos/model-photos';
import type { GuideCard, TopicLink } from '../paper/guide-card';
import { Headline } from '../paper/headline';
import { Steady } from '../paper/steady';
import paper from '../paper/paper-tokens.module.css';
import print from '../paper/paper-type.module.css';
import styles from './colour-block.module.css';

/** The bike's width on the page (front-tokens.module.css), its studio round it included. */
const BIKE_SIZES = '(min-width: 90rem) 34rem, (min-width: 64rem) 38vw, 1px';

/** A bike cut out of its photo, to stand on a page of colour. */
export interface ParkedBike {
  photo: ModelPhoto;
  box: MaskBox;
}

export interface ColourBlockView {
  /** Null for the guides that have no topic: a plain page without a name. */
  topic: TopicLink | null;
  guides: readonly GuideCard[];
}

export interface ColourBlockProps extends ColourBlockView {
  /** Beside the lead story, or in a row of colours: its wide first page or its narrow second. */
  place: 'beside' | 'wide' | 'narrow';
  /** The shop's bike: it parks on the wide page about renting. */
  parked: ParkedBike | null;
}

/** Guides without a photo, printed on a page of their topic's colour, the newest the largest. */
export function ColourBlock({ topic, guides, place, parked }: ColourBlockProps) {
  // Under the topic's name the titles are a level down; without one they are the page's own.
  const level = topic ? 'h3' : 'h2';
  const bike = place === 'wide' && topic?.topic === 'RENTING_RIDING' ? parked : null;
  const story = (guide: GuideCard) => (
    <article key={guide.id} className={styles.story}>
      <Link href={guide.href} className={`${print.link} ${print.hit} ${styles.link}`}>
        <Headline as={level} title={guide.title} className={styles.title} />
      </Link>
      <p className={styles.description}>
        <Steady words={guide.description} />
      </p>
    </article>
  );
  return (
    <div
      className={`${paper.palette} ${styles.block}`}
      data-topic={topic?.topic}
      data-place={place}
      data-parked={bike ? 'true' : undefined}
    >
      {topic && (
        <h2 className={styles.topic}>
          <Link href={topic.href} className={`${print.link} ${print.hit}`}>
            {topic.name}
          </Link>
        </h2>
      )}
      {guides.slice(0, 1).map(story)}
      {guides.length > 1 && <div className={styles.rest}>{guides.slice(1).map(story)}</div>}
      {bike && (
        <div className={styles.bike}>
          <BikeCutout photo={bike.photo} box={bike.box} sizes={BIKE_SIZES} />
        </div>
      )}
    </div>
  );
}
