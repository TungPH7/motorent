import styles from './letter-marks.module.css';

/** The postmark in the drawing's own box: two rings, the arc its town runs on, the waves. */
const BOX = '0 0 210 130';
const CENTRE = { x: 66, y: 65 };
const RINGS = [56, 35];
const ARC = 'M22.5 65a43.5 43.5 0 0 1 87 0';
const WAVE = 'q11 -8 22 0t22 0t22 0t22 0';
const WAVES = ['M116.8 34', 'M118.4 50', 'M120 66', 'M118.4 82', 'M116.8 98']
  .map((start) => `${start}${WAVE}`)
  .join('');
/** Where its two lines of figures stand. */
const LINES_Y = [62, 80];

export interface PostmarkProps {
  /** Of its arc: one of its own on the page. */
  arcId: string;
  place: string;
  /** The two lines of the date (postmark-date). */
  date: readonly string[];
}

/** The mark of the shop's town and of the FAQ's last update, half over the stamp. */
export function Postmark({ arcId, place, date }: PostmarkProps) {
  return (
    <svg className={styles.postmark} viewBox={BOX} focusable="false" data-postmark="">
      {RINGS.map((radius) => (
        <circle key={radius} cx={CENTRE.x} cy={CENTRE.y} r={radius} />
      ))}
      <path d={WAVES} />
      <path id={arcId} d={ARC} stroke="none" />
      <text className={styles.place}>
        <textPath href={`#${arcId}`} startOffset="50%">
          {place}
        </textPath>
      </text>
      {date.map((line, index) => (
        <text key={line} x={CENTRE.x} y={LINES_Y[index]} className={styles.date}>
          {line}
        </text>
      ))}
    </svg>
  );
}
