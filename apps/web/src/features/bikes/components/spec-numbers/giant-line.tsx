import styles from './spec-numbers.module.css';

/** The text's own drawing box; the stylesheet gives the line its real size and proportions. */
const LENGTH = 440;
const FONT_SIZE = 100;
/** How tall a digit of Google Sans Flex stands at that size (1432/2000). */
const DIGIT_HEIGHT = 71.6;
/** Up to so many letters, "12 L", a line is stretched to more than twice its own width. */
const SHORT_LINE = 4;

/**
 * A number and its unit on one line, stretched like the letters of a printed poster to the width
 * the stylesheet gives it: "12 L" runs as wide as "1,500 W", in every language and on every screen.
 */
export function GiantLine({ text }: { text: string }) {
  return (
    <svg
      viewBox={`0 0 ${LENGTH} ${DIGIT_HEIGHT}`}
      preserveAspectRatio="none"
      className={styles.giant}
      data-short={text.length > SHORT_LINE ? undefined : ''}
      role="img"
      aria-label={text}
    >
      <text
        y={DIGIT_HEIGHT}
        fontSize={FONT_SIZE}
        textLength={LENGTH}
        lengthAdjust="spacingAndGlyphs"
        aria-hidden="true"
      >
        {text}
      </text>
    </svg>
  );
}
