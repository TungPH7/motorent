import { fittedSize } from '~/lib/format/text-fit';
import { DIAL, dialPoint, type DialShape } from '~/lib/prices/dial-shape';
import { pumpHref, slicePart, type PumpPart } from '~/lib/prices/pump-parts';
import styles from './late-return.module.css';

/** The hours written on the ring. */
const NUMBERS = [0, 1, 2, 3, 4, 6, 9, 12, 15, 18, 21];
/** The degrees of an hour on a dial of 24. */
const HOUR_DEGREES = 15;
/** The shop's name on the plate: its size as drawn, and the letters that fit at that size. */
const NAME_FIT = { size: 22, units: 8 };

export interface DialPumpProps {
  shape: Pick<DialShape, 'hours'>;
  shopName: string;
  place: string;
  /** The address of the pump's drawing (lib/prices/pump-art). */
  art: string;
}

/**
 * A petrol pump whose dial counts the hours after the return time: green while it is free, yellow
 * for the hours that are paid, dark from the hour a whole day is charged. A picture: the words
 * beside it say all of it.
 */
export function DialPump({ shape, shopName, place, art }: DialPumpProps) {
  const part = (id: PumpPart) => <use href={pumpHref(art, id)} width="560" height="900" />;
  return (
    <svg viewBox="0 0 560 900" className={styles.pump} aria-hidden="true" focusable="false">
      <g className={styles.byDay}>{part('pump-day')}</g>
      <g className={styles.byNight}>{part('pump-night')}</g>
      <g className={styles.plate} textAnchor="middle">
        <g className={styles.byDay}>{part('plate-day')}</g>
        <g className={styles.byNight}>{part('plate-night')}</g>
        <text
          x={DIAL.x}
          y="601"
          className={styles.shop}
          fontSize={fittedSize(shopName, NAME_FIT)}
          fontWeight="900"
          letterSpacing="1.5"
        >
          {shopName}
        </text>
        <text x={DIAL.x} y="630" fontSize="17" fontWeight="700">
          {place}
        </text>
      </g>
      {/* The last slice first: each covers the edge of the one after it. */}
      {shape.hours.toReversed().map((hour) => (
        <g
          key={hour}
          transform={`rotate(${(hour - 1) * HOUR_DEGREES} ${DIAL.x} ${DIAL.y})`}
          data-hour={hour}
        >
          {part(slicePart(hour))}
        </g>
      ))}
      <g textAnchor="middle" fontSize="20" fontWeight="800">
        {NUMBERS.map((hour) => {
          const [left, top] = dialPoint(201, hour);
          return (
            <text key={hour} x={left} y={top + 7}>
              {hour}
            </text>
          );
        })}
      </g>
      {part('hand')}
    </svg>
  );
}
