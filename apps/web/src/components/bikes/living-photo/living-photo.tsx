'use client';

import Image from 'next/image';
import styles from './living-photo.module.css';
import { useLivingPhoto } from './use-living-photo';

export interface LivingPhotoProps {
  /** The photo's path on the site (/photos/…). */
  src: string;
  /** Its depth map's path; null keeps the still image only. */
  depthSrc: string | null;
  alt: string;
  sizes: string;
  /** The page's LCP: fetched at once and first (no preload); else loaded when scrolled to. */
  priority: boolean;
  /** The page's own class for the image. */
  className?: string | undefined;
  /**
   * The photo is in a sideways scroller (a gallery): a sideways swipe must keep scrolling it, so
   * the bike moves with the device's tilt and breathing only. Elsewhere a sideways drag turns it.
   */
  inScroller?: boolean | undefined;
  /**
   * The bike stands on the page's own scenery (an island): cut out of its background in both
   * colour modes, or shown as a white-bordered card where it cannot be.
   */
  cutout?: boolean | undefined;

  /**
   * Keep the still photo only: no canvas, or the one it has goes (an island flying away while the
   * next one takes the page's one canvas). A cut-out photo stays cut out, or stays a card.
   */
  still?: boolean | undefined;
  /** Hears whether the bike moves now: true once the canvas shows it, false when that ends. */
  onLivingChange?: ((living: boolean) => void) | undefined;
}

/**
 * A model photo inside the page's photo frame (position: relative, fixed ratio), which it fills.
 * The still image is the same next/image as before; with a depth map that has loaded, dark mode
 * cuts the bike out of its background with the map's mask and lays a red halo under it, and on a
 * device that can animate, a WebGL canvas takes over once its first frame is drawn
 * (useLivingPhoto). With `cutout`, the mask applies in light mode too.
 */
export function LivingPhoto({
  src,
  depthSrc,
  alt,
  sizes,
  priority,
  className,
  inScroller = false,
  cutout = false,

  still = false,
  onLivingChange,
}: LivingPhotoProps) {
  const {
    frameRef,
    imageRef,
    canvasRef,
    hasDepth,
    hasMap,
    hasCanvas,
    living,
    cutoutState,
    frameStyle,
  } = useLivingPhoto(src, depthSrc, { cutout, still, onLivingChange });
  return (
    <div
      ref={frameRef}
      className={styles.frame}
      style={frameStyle}
      data-depth={hasDepth ? '' : undefined}
      data-mask={hasMap ? 'ready' : undefined}
      data-living={living ? 'on' : undefined}
      data-in-scroller={inScroller ? '' : undefined}
      data-cutout={cutoutState}
    >
      <Image
        ref={imageRef}
        src={src}
        alt={alt}
        fill
        loading={priority ? 'eager' : 'lazy'}
        {...(priority && { fetchPriority: 'high' as const })}
        sizes={sizes}
        className={className === undefined ? styles.photo : `${styles.photo} ${className}`}
      />
      {hasCanvas && <canvas ref={canvasRef} className={styles.canvas} aria-hidden="true" />}
    </div>
  );
}
