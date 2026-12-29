import type { ReactNode } from 'react';
import type { MaskBox } from '~/lib/photos/mask-box';
import type { ModelPhoto } from '~/lib/photos/model-photos';
import styles from './poster-bike.module.css';
import { posterBikeStyle } from './poster-bike-style';

export interface BikeStandProps {
  /** The photo whose bike sets the size of the stand. */
  photo: ModelPhoto;
  box: MaskBox | null;
  /** Not on show: laid ready under the poster, for the bike a guest may choose next. */
  hidden?: boolean;
  className?: string | undefined;
  children: ReactNode;
}

/** The place on a poster where a bike stands, as large as the bike itself, its shadow under it. */
export function BikeStand({ photo, box, hidden = false, className, children }: BikeStandProps) {
  return (
    <div
      className={className === undefined ? styles.bike : `${styles.bike} ${className}`}
      style={posterBikeStyle(photo, box)}
      data-cutout={box && photo.depthSrc ? 'true' : undefined}
      data-shown={hidden ? undefined : 'true'}
      aria-hidden={hidden ? 'true' : undefined}
    >
      {children}
    </div>
  );
}
