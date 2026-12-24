import type { ReactElement } from 'react';
import type { ThemeKey } from '@motorent/contracts/themes';
import { ChristmasDecor } from './christmas-decor';
import { FireworksDecor } from './fireworks-decor';
import { MidAutumnDecor } from './mid-autumn-decor';
import { TetDecor } from './tet-decor';
import styles from './theme-decor.module.css';

/** One drawing per theme: a new theme key fails the typecheck until it has one. */
const DRAWINGS: Record<ThemeKey, () => ReactElement> = {
  TET: TetDecor,
  FIREWORKS: FireworksDecor,
  MID_AUTUMN: MidAutumnDecor,
  CHRISTMAS: ChristmasDecor,
};

/**
 * The drawings behind the home page title on a holiday (mockup 05). Pure server markup and CSS:
 * no image, no script, and only transform and opacity move. Nothing when no theme is on.
 */
export function ThemeDecor({ theme }: { theme: ThemeKey | null }) {
  if (theme === null) return null;
  const Drawing = DRAWINGS[theme];
  return (
    <div
      className={theme === 'FIREWORKS' ? `${styles.decor} ${styles.sky}` : styles.decor}
      aria-hidden="true"
    >
      <Drawing />
    </div>
  );
}
