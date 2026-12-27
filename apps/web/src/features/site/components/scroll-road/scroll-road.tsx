import { storyObjectHref } from '~/lib/story/story-object-ids';
import styles from './scroll-road.module.css';

/**
 * The home story's progress road (spec §5.4): a small road with centre dashes along the bottom
 * edge, under the dock; its asphalt runs in and the red scooter rides ahead of it as the guest
 * scrolls. Decoration only, hidden from screen readers; shown only where the browser ties motion
 * to the scroll and the reader allows motion (scroll-road.module.css).
 */
export function ScrollRoad({ spriteUrl }: { spriteUrl: string }) {
  return (
    <div className={styles.road} aria-hidden="true">
      <span className={styles.track}>
        <span className={styles.fill} />
      </span>
      <span className={styles.rider}>
        <svg className={styles.bike} viewBox="0 0 60 40" focusable="false">
          <use href={storyObjectHref(spriteUrl, 'scooter')} />
        </svg>
      </span>
    </div>
  );
}
