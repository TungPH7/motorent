import { PHOTO_LONG_EDGE_PX, type PhotoKind } from '@motorent/contracts/photos';
import { HERO_LONG_EDGE_PX } from '~/config/app-config';

/** The long edge a photo of this kind keeps: the home hero fills a desktop screen. */
export function longEdgeFor(kind: PhotoKind): number {
  return kind === 'HOME_HERO_WIDE' || kind === 'HOME_HERO_TALL'
    ? HERO_LONG_EDGE_PX
    : PHOTO_LONG_EDGE_PX;
}
