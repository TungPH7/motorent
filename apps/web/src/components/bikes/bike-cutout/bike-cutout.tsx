import Image from 'next/image';
import type { CSSProperties } from 'react';
import { bikeCut } from '~/lib/photos/bike-cut';
import type { MaskBox } from '~/lib/photos/mask-box';
import type { ModelPhoto } from '~/lib/photos/model-photos';
import styles from './bike-cutout.module.css';

export interface BikeCutoutProps {
  photo: ModelPhoto;
  /** Where the bike stands in its photo (lib/photos/bike-box); null shows the photo whole. */
  box: MaskBox | null;
  sizes: string;
}

/**
 * A bike cut out of its studio photo, as large as `--bike-height` and `--bike-width` (all the room
 * there is without it) allow. A picture for the eye only, fetched when it comes near: the words
 * beside it name the bike.
 */
export function BikeCutout({ photo, box, sizes }: BikeCutoutProps) {
  const { ratio, photoRatio, photo: laid, mask } = bikeCut(photo, box);
  return (
    <span
      className={styles.bike}
      style={{ '--bike-ratio': ratio.toFixed(4) } as CSSProperties}
      data-cutout={mask === null ? undefined : 'true'}
    >
      <span
        className={styles.frame}
        style={{
          aspectRatio: photoRatio.toFixed(4),
          ...(laid && {
            inlineSize: laid.width,
            insetInlineStart: laid.left,
            insetBlockStart: laid.top,
          }),
          ...(mask !== null && { '--bike-mask': mask }),
        }}
      >
        <Image src={photo.src} alt="" fill sizes={sizes} loading="lazy" className={styles.photo} />
      </span>
    </span>
  );
}
