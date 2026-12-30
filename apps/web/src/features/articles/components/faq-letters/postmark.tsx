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

/** One drawing serves the page; a question's or a group's id never reads like these (heading-ids). */
const DRAWING_ID = 'faq-postmark';
const ARC_ID = 'faq-postmark-arc';

export interface PostmarkDrawingProps {
  place: string;
  /** The two lines of the date (postmark-date). */
  date: readonly string[];
}

/** The mark of the shop's town and of the FAQ's last update, drawn once and shown by each letter. */
export function PostmarkDrawing({ place, date }: PostmarkDrawingProps) {
  return (
    <svg className={styles.drawing} aria-hidden="true" focusable="false">
      <symbol id={DRAWING_ID} viewBox={BOX}>
        {RINGS.map((radius) => (
          <circle key={radius} cx={CENTRE.x} cy={CENTRE.y} r={radius} />
        ))}
        <path d={WAVES} />
        <path id={ARC_ID} d={ARC} stroke="none" />
        <text className={styles.place}>
          <textPath href={`#${ARC_ID}`} startOffset="50%">
            {place}
          </textPath>
        </text>
        {date.map((line, index) => (
          <text key={line} x={CENTRE.x} y={LINES_Y[index]} className={styles.date}>
            {line}
          </text>
        ))}
      </symbol>
    </svg>
  );
}

/** The postmark on a letter, half over its stamp. */
export function Postmark() {
  return (
    <svg className={styles.postmark} viewBox={BOX} focusable="false" data-postmark="">
      <use href={`#${DRAWING_ID}`} />
    </svg>
  );
}
