import type { CSSProperties } from 'react';
import hidden from '~/components/visually-hidden/visually-hidden.module.css';
import { FlipNumber } from '../flip-number/flip-number';
import type { PriceRowView } from '../price-page/price-view';
import tokens from '../price-page/price-tokens.module.css';
import styles from './price-row.module.css';

/** The sign writes dong after its leaves, as petrol stations do. */
const DONG = '₫';

export interface PriceRowProps {
  row: PriceRowView;
  digits: readonly string[];
  from: readonly string[];
  turn: number;
  /** The small line: an estimate, or the words to ask the shop. */
  line: string | null;
  /** The row in words, for a screen reader. */
  sentence: string;
}

/** One bike on the sign, in its own colour: its name, its total on flip leaves, and an estimate. */
export function PriceRow({ row, digits, from, turn, line, sentence }: PriceRowProps) {
  const blank = digits.every((digit) => digit === '');
  return (
    <li
      className={`${tokens.palette} ${styles.row}`}
      data-palette={row.palette}
      style={{ '--price-name-units': row.nameUnits } as CSSProperties}
    >
      <span className={hidden.hidden} data-sentence="">
        {sentence}
      </span>
      <span className={styles.name} aria-hidden="true">
        {row.brand && <span className={styles.brand}>{row.brand} </span>}
        <span className={styles.model}>{row.name}</span>
      </span>
      {row.hasLine && (
        <span className={styles.line} aria-hidden="true">
          {line}
        </span>
      )}
      <span className={styles.total} aria-hidden="true">
        <FlipNumber digits={digits} from={from} turn={turn} grouped />
        <span className={styles.dong} data-blank={blank || undefined}>
          {DONG}
        </span>
      </span>
    </li>
  );
}
