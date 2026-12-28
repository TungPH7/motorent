import { SNOW_COLUMNS } from '~/lib/theme-decor/shapes';
import { FallingPieces } from './falling-pieces';

/** Christmas and New Year: snow falling behind the text. */
export function ChristmasDecor() {
  return <FallingPieces columns={SNOW_COLUMNS} piece="flake" />;
}
