import type { PublicBikeModel } from '@motorent/contracts/public-site';
import type { Locale } from '~/config/i18n';
import { IslandSectionView } from './island-section-view';
import { useIslandBikes } from './use-island-bikes';

export interface IslandSectionProps {
  models: readonly PublicBikeModel[];
  locale: Locale;
  now: Date;
}

/**
 * The home page's island section (spec §5.4 rows 2–3, §5.8): each listed bike with a photo stands
 * on its own cloud island, cut out of its photo as a living photo; the list (a chip strip on a
 * phone), previous and next fly from island to island. Worked out on the server, like the ring
 * chat button: the client view gets paths and words only. Nothing renders without a bike to show.
 */
export function IslandSection({ models, locale, now }: IslandSectionProps) {
  const { bikes, labels } = useIslandBikes(models, locale, now);
  const [first, ...rest] = bikes;
  if (first === undefined) return null;
  return <IslandSectionView bikes={[first, ...rest]} labels={labels} />;
}
