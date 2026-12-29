import type { ReactNode } from 'react';
import { CementTiles } from './cement-tiles';
import tokens from './paper-tokens.module.css';
import './one-stylesheet';
import styles from './paper-sheet.module.css';
import type { PaperTiles } from './paper-tiles';

/**
 * The page's main as a newspaper on a floor of cement tiles: a sheet with the serrated edges of
 * cut newsprint, another under it. Sizes inside may use `--paper-u`, a pixel of the drawing.
 */
export function PaperSheet({ tiles, children }: { tiles: PaperTiles; children: ReactNode }) {
  return (
    <main id="main" className={`${tokens.tokens} ${styles.main}`} data-tiles={tiles}>
      <div className={styles.floor}>
        <CementTiles />
        <div className={styles.sheet}>
          <div className={styles.page}>{children}</div>
        </div>
      </div>
    </main>
  );
}
