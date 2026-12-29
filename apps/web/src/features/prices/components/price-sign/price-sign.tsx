'use client';

import { useId } from 'react';
import { writeDays } from '~/lib/prices/day-text';
import { DayPicker } from '../day-picker/day-picker';
import { ParkedBike, type ParkedBikeProps } from '../parked-bike/parked-bike';
import type { PriceSignView } from '../price-page/price-view';
import { PriceRow } from '../price-row/price-row';
import { SignBox, SignCap, SignFoot, SignSky } from '../sign-frame/sign-frame';
import { SignMessage, type SignContact } from '../sign-message/sign-message';
import { PRICE_SIGN_ID } from './price-sign-id';
import styles from './price-sign.module.css';
import { usePriceSign } from './use-price-sign';

export interface PriceSignProps {
  /** The page's own heading. */
  title: string;
  view: PriceSignView;
  contact: SignContact | null;
  /** The address of the chat apps' marks (lib/chat/chat-marks). */
  marks: string;
  shopName: string;
  capLines: 1 | 2;
  /** The bike parked by the sign on a wide screen; none without a photo. */
  bike?: ParkedBikeProps | undefined;
}

/**
 * The petrol station's price sign (approved drawing "PricesPump", 29/12): the visitor picks a number
 * of days and the leaves turn to the total for every bike. On a phone the days are picked on the
 * sign itself; on a wide screen beside it, over the bike.
 */
export function PriceSign({
  title,
  view,
  contact,
  marks,
  shopName,
  capLines,
  bike,
}: PriceSignProps) {
  const headingId = useId();
  const { days, note, rows } = usePriceSign(view);
  const { words } = view;
  return (
    <section id={PRICE_SIGN_ID} className={styles.panel}>
      <div className={styles.scene}>
        <SignSky />
        <h1 className={styles.title}>{title}</h1>
        <div className={styles.picker}>
          <DayPicker value={days} presets={view.presets} words={words} />
        </div>
        {contact && (
          <div className={styles.message}>
            <SignMessage contact={contact} days={days.days} marks={marks} shopName={shopName} />
          </div>
        )}
        {bike && (
          <div className={styles.bike}>
            <ParkedBike {...bike} />
          </div>
        )}
        <div className={styles.sign}>
          <div className={styles.body}>
            <SignBox />
            <SignCap shopName={shopName} lines={capLines} />
            <div className={styles.head}>
              <p id={headingId} className={styles.heading}>
                {writeDays(words.totalFor, days.days)}
              </p>
              {/* All the lines there can be, one shown: the longest keeps the room for each. */}
              <div className={styles.notes}>
                {Object.entries(view.notes).map(([key, text]) => (
                  <p key={key} className={styles.note} data-shown={key === note || undefined}>
                    {text}
                  </p>
                ))}
              </div>
            </div>
            <ul role="list" className={styles.rows} aria-labelledby={headingId} aria-live="polite">
              {rows.map(({ row, ...shown }) => (
                <PriceRow key={row.slug} row={row} turn={days.turn} {...shown} />
              ))}
            </ul>
          </div>
          <SignFoot />
        </div>
      </div>
    </section>
  );
}
