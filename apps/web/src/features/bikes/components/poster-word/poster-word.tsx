import type { CSSProperties } from 'react';
import { heavyCapitalsEm } from '~/lib/format/text-fit';
import styles from './poster-word.module.css';

/** The drawing's font size, and how tall a capital of Google Sans Flex stands at it (1432/2000). */
const FONT_SIZE = 100;
const CAPITAL_HEIGHT = 71.6;

/**
 * The bike's name in giant capitals, stretched like the letters of a printed poster to the box the
 * stylesheet gives it. The box takes the word's own length (`--poster-word-em`) into account, so a
 * long name is set smaller rather than squeezed thin. Decoration: the name is in the heading.
 */
export function PosterWord({ word }: { word: string }) {
  const em = heavyCapitalsEm(word);
  const length = Math.round(em * FONT_SIZE);
  return (
    <svg
      viewBox={`0 0 ${length} ${CAPITAL_HEIGHT}`}
      preserveAspectRatio="none"
      className={styles.word}
      style={{ '--poster-word-em': em.toFixed(3) } as CSSProperties}
      aria-hidden="true"
      focusable="false"
    >
      <text
        y={CAPITAL_HEIGHT}
        fontSize={FONT_SIZE}
        textLength={length}
        lengthAdjust="spacingAndGlyphs"
      >
        {word}
      </text>
    </svg>
  );
}
