import type { CSSProperties } from 'react';
import styles from './flip-number.module.css';

/** A dot stands before each three digits, as prices in dong are written. */
const GROUP = 3;

export interface FlipNumberProps {
  /** One digit for each leaf, '' for a blank one (lib/prices/price-leaves). */
  digits: readonly string[];
  /** What the leaves showed before, to turn from; none for a number that stands still. */
  from?: readonly string[] | null;
  /** Counts the changes: a leaf that turns again starts over. */
  turn?: number;
  /** Dots between the thousands. */
  grouped?: boolean;
}

/**
 * A number on the flip leaves of a petrol station's sign. Each leaf lies on its newest digit from
 * the start; a flap with the old one falls over it, by CSS alone, and is gone at the end, so a turn
 * that is cut short can never leave a leaf between two digits. Its sizes and colours are the
 * `--flip-*` properties of what it stands in. The leaves are a picture: say the number in words
 * beside it.
 */
export function FlipNumber({ digits, from = null, turn = 0, grouped = false }: FlipNumberProps) {
  const last = digits.length - 1;
  const first = digits.findIndex((digit) => digit !== '');
  const turns = (index: number) => from !== null && from[index] !== digits[index];
  return (
    <span className={styles.number} aria-hidden="true">
      {digits.map((digit, index) => (
        // The place of a leaf is what it is.
        <Leaf
          key={last - index}
          digit={digit}
          old={turns(index) ? (from?.[index] ?? '') : null}
          turn={turn}
          order={digits.filter((_, right) => right > index && turns(right)).length}
          dot={
            grouped && index < last && (last - index) % GROUP === 0
              ? first >= 0 && index >= first
                ? 'shown'
                : 'blank'
              : null
          }
        />
      ))}
    </span>
  );
}

interface LeafProps {
  digit: string;
  /** The digit the leaf turns from; null when it stays. */
  old: string | null;
  turn: number;
  /** How many leaves turn before this one. */
  order: number;
  dot: 'shown' | 'blank' | null;
}

function Leaf({ digit, old, turn, order, dot }: LeafProps) {
  return (
    <>
      <span className={styles.leaf} data-leaf="">
        <span className={styles.face}>{digit}</span>
        {old !== null && (
          <span
            key={turn}
            className={styles.turn}
            style={{ '--flip-order': order } as CSSProperties}
            data-flap=""
          >
            <span className={`${styles.face} ${styles.under}`}>{old}</span>
            <span className={styles.flap}>
              <span className={`${styles.face} ${styles.front}`}>{old}</span>
              <span className={`${styles.face} ${styles.back}`}>{digit}</span>
            </span>
          </span>
        )}
      </span>
      {dot && <span className={styles.dot} data-dot={dot} />}
    </>
  );
}
