'use client';

import type { CSSProperties } from 'react';
import hidden from '~/components/visually-hidden/visually-hidden.module.css';
import type { DialShape } from '~/lib/prices/dial-shape';
import { FlipNumber } from '../flip-number/flip-number';
import { SectionHeading, SectionText } from '../section-heading/section-heading';
import { DialPump } from './dial-pump';
import styles from './late-return.module.css';
import type { LateRule, LateView } from './late-view';
import { useLateReturn } from './use-late-return';

const HEADING_ID = 'prices-late';
/** The sign writes dong after its leaves, as petrol stations do. */
const DONG = '₫';

/**
 * What a late return costs (approved drawing "PricesPump", 29/12): three rules in words, and a pump
 * whose dial shows them for the page's first bike and the days chosen on the sign.
 */
export function LateReturn({ view }: { view: LateView }) {
  const dial = useLateReturn(view.dial);
  return (
    <section
      aria-labelledby={HEADING_ID}
      className={styles.panel}
      data-dial={dial !== null || undefined}
      style={{ '--late-title-units': view.titleUnits } as CSSProperties}
    >
      <div className={styles.intro}>
        <SectionHeading id={HEADING_ID}>{view.title}</SectionHeading>
        {dial && (
          <div className={styles.long}>
            <SectionText>{dial.intro}</SectionText>
          </div>
        )}
      </div>
      <div className={styles.rules}>
        <Rule {...view.free} tone="free" />
        <Rule {...view.hourly} tone="hourly" />
        <Rule {...view.day} tone="day" />
        {dial && (
          <div className={styles.example}>
            <div className={styles.long}>
              <SectionText>{dial.hand}</SectionText>
            </div>
            <div className={styles.short}>
              <SectionText>{dial.example}</SectionText>
            </div>
            <p className={styles.fee}>
              <span className={hidden.hidden}>{dial.fee}</span>
              <FlipNumber digits={dial.digits} grouped />
              <span className={styles.dong} aria-hidden="true">
                {DONG}
              </span>
            </p>
          </div>
        )}
      </div>
      {dial && (
        <div className={styles.dial}>
          <DialPump shape={dial.shape} shopName={dial.shopName} place={dial.place} art={dial.art} />
          <p className={styles.cover}>
            <span className={styles.amount}>{dial.day}</span>
            <span className={styles.oneDay}>{dial.oneDay}</span>
          </p>
        </div>
      )}
      {dial && <Leaders {...dial.shape.leaders} />}
    </section>
  );
}

type Tone = keyof DialShape['leaders'];

function Rule({ title, text, tone }: LateRule & { tone: Tone }) {
  return (
    <div className={styles.rule}>
      <h3 className={`${styles.title} ${styles.tone}`} data-tone={tone}>
        {title}
      </h3>
      <SectionText>{text}</SectionText>
    </div>
  );
}

/** On a wide screen a line leads from each part of the dial to its rule. */
function Leaders(leaders: DialShape['leaders']) {
  return (
    <svg viewBox="0 0 1408 780" className={styles.leaders} aria-hidden="true" focusable="false">
      {(['free', 'hourly', 'day'] as const).map((tone) => {
        const leader = leaders[tone];
        return (
          leader && (
            <g key={tone} className={styles.tone} data-tone={tone}>
              <path
                d={leader.path}
                fill="none"
                stroke="currentColor"
                strokeWidth="3"
                strokeLinejoin="round"
              />
              <circle cx={leader.at[0]} cy={leader.at[1]} r="10.5" className={styles.dot} />
              <circle cx={leader.at[0]} cy={leader.at[1]} r="7.5" fill="currentColor" />
            </g>
          )
        );
      })}
    </svg>
  );
}
