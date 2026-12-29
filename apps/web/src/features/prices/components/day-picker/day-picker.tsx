'use client';

import { useId } from 'react';
import hidden from '~/components/visually-hidden/visually-hidden.module.css';
import { PRICE_DAYS_MAX, PRICE_DAYS_MIN } from '~/lib/prices/price-days';
import { leaves } from '~/lib/prices/price-leaves';
import { writeDays, type DayText } from '~/lib/prices/day-text';
import { FlipNumber } from '../flip-number/flip-number';
import type { PriceDays } from '../price-days/use-price-days';
import styles from './day-picker.module.css';
import { useHoldRepeat } from './use-hold-repeat';

/** The leaves the number of days takes, up to 90. */
const DAY_LEAVES = 2;

export interface DayPickerWords {
  question: string;
  less: string;
  more: string;
  /** "4 days". */
  days: DayText;
  /** On a phone the sentence runs through the leaves: "Total for", the number, "days". */
  before: string;
  after: DayText;
}

export interface DayPickerProps {
  value: Pick<PriceDays, 'days' | 'from' | 'turn' | 'choose' | 'step'>;
  presets: readonly { days: number; label: string }[];
  words: DayPickerWords;
}

/** One day less or more, five usual numbers of days, and the days chosen on two flip leaves. */
export function DayPicker({ value, presets, words }: DayPickerProps) {
  const questionId = useId();
  const { days, from, turn, choose, step } = value;
  return (
    <div role="group" aria-labelledby={questionId} className={styles.picker}>
      <h2 id={questionId} className={`${hidden.hidden} ${styles.question}`}>
        {words.question}
      </h2>
      <div className={styles.count}>
        <StepButton
          label={words.less}
          sign="M4 12h16"
          atEnd={days <= PRICE_DAYS_MIN}
          onStep={() => step(-1)}
        />
        <div className={styles.shown}>
          <span className={hidden.hidden}>{writeDays(words.days, days)}</span>
          <span className={styles.word} aria-hidden="true">
            {words.before}
          </span>
          <FlipNumber
            digits={leaves(days, DAY_LEAVES)}
            from={leaves(from, DAY_LEAVES)}
            turn={turn}
          />
          <span className={styles.word} aria-hidden="true">
            {writeDays(words.after, days)}
          </span>
        </div>
        <StepButton
          label={words.more}
          sign="M4 12h16M12 4v16"
          atEnd={days >= PRICE_DAYS_MAX}
          onStep={() => step(1)}
        />
      </div>
      <div className={styles.presets}>
        {presets.map((preset) => (
          <button
            key={preset.days}
            type="button"
            className={`${styles.key} ${styles.preset}`}
            aria-label={preset.label}
            onClick={() => choose(preset.days)}
          >
            {preset.days}
          </button>
        ))}
      </div>
    </div>
  );
}

interface StepButtonProps {
  label: string;
  /** The minus or the plus, drawn in a 24 × 24 box. */
  sign: string;
  /** No further in this direction. The button keeps its place and its focus. */
  atEnd: boolean;
  onStep: () => void;
}

function StepButton({ label, sign, atEnd, onStep }: StepButtonProps) {
  const handlers = useHoldRepeat(onStep);
  return (
    <button
      type="button"
      className={`${styles.key} ${styles.step}`}
      aria-label={label}
      aria-disabled={atEnd || undefined}
      {...handlers}
    >
      <svg
        viewBox="0 0 24 24"
        aria-hidden="true"
        focusable="false"
        className={styles.sign}
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeWidth="3.6"
      >
        <path d={sign} />
      </svg>
    </button>
  );
}
