import { SignPosts } from '../sign-posts/sign-posts';
import styles from './sign-frame.module.css';

/** The sky over the forecourt, its curb and its ground. */
export function SignSky() {
  return <div className={styles.sky} aria-hidden="true" />;
}

/** The sign's box: its lit face, and its side in the shade. */
export function SignBox() {
  return (
    <>
      <div className={styles.glow} aria-hidden="true" />
      <div className={styles.box} aria-hidden="true">
        <span className={styles.capSide} />
        <span className={styles.side} />
        <span className={styles.face} />
      </div>
    </>
  );
}

export interface SignCapLook {
  lines: 1 | 2;
  /** Too small on a phone to count as large text: it needs more contrast. */
  small: boolean;
}

/** The letters the wide cut of the font has (packages/brand/README.md). */
const WIDE_CAPITALS = /^[A-Za-z0-9 &'.-]+$/;

/**
 * The shop's name over the sign, in wide capitals when they can write all of it. The page's header
 * names the shop already.
 */
export function SignCap({ shopName, lines, small }: SignCapLook & { shopName: string }) {
  return (
    <p
      className={styles.cap}
      data-lines={lines}
      data-small={small || undefined}
      data-wide={WIDE_CAPITALS.test(shopName) || undefined}
      aria-hidden="true"
    >
      <span>{shopName}</span>
    </p>
  );
}

/** The two posts the sign stands on, in their concrete foot. */
export function SignFoot() {
  return (
    <div className={styles.foot} aria-hidden="true">
      <span className={styles.shadow} />
      <SignPosts className={styles.posts} />
      <span className={styles.plinth} />
    </div>
  );
}
