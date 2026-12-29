import type { UnitView } from '~/lib/bikes/unit-view';
import type { MaskBox } from '~/lib/photos/mask-box';
import type { ModelPhoto } from '~/lib/photos/model-photos';
import { paintClass } from '../paint-chip/paint-chip';
import { BikeStand } from '../poster-bike/bike-stand';
import { bikeOutlineStyle } from './bike-outline-style';
import styles from './bike-outline.module.css';

/** The tag's paper, tied by its hole. */
const PAPER = 'M26 74L52 48h92l26 26v88q0 6-6 6H32q-6 0-6-6z';

export interface BikeOutlineProps {
  /** Another photo of the model and where its bike stands: only the shape in its map is used. */
  photo: ModelPhoto;
  box: MaskBox;
  color: UnitView['color'];
  /** "The shape of a VinFast Evo in blue paint". */
  label: string;
  /** "No photo yet". */
  tag: string;
  gone: boolean;
}

/**
 * A bike nobody has taken a photo of in its colour: the model's shape in the bike's own paint, with
 * a shop's paper tag that says so. Another colour's photo would promise the wrong bike.
 */
export function BikeOutline({ photo, box, color, label, tag, gone }: BikeOutlineProps) {
  return (
    <BikeStand photo={photo} box={box} className={styles.stand}>
      <div
        role="img"
        aria-label={label}
        className={`${paintClass(color)} ${styles.shape}`}
        style={bikeOutlineStyle(box)}
        data-gone={gone ? 'true' : undefined}
      />
      <div className={styles.tag}>
        <svg viewBox="0 0 190 190" className={styles.paper} aria-hidden="true" focusable="false">
          <path
            d="M93 0C86-8 92-15 98-14S107-4 103 6L98 64L93 0"
            className={styles.string}
            strokeWidth="2.6"
          />
          <g transform="rotate(-4 98 62)">
            <path d={PAPER} className={styles.shadow} transform="translate(4 7)" />
            <path d={PAPER} className={styles.face} />
            <circle cx="98" cy="64" r="8" className={styles.ring} />
            <circle cx="98" cy="64" r="4.5" className={styles.hole} />
          </g>
        </svg>
        <p className={styles.text}>{tag}</p>
      </div>
    </BikeStand>
  );
}
