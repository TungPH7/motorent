import type { PublicBikeModel, PublicSite } from '@motorent/contracts/public-site';
import { useTranslations } from 'next-intl';
import type { Locale } from '~/config/i18n';
import type { MaskBox } from '~/lib/photos/mask-box';
// The board before the page with no bikes: Next cuts the stylesheets by the order of the imports
// (next.config.ts, scripts/check-stylesheets.mjs).
import { PosterBoard } from '../poster-board/poster-board';
import { NoBikesPoster } from '../no-bikes-poster/no-bikes-poster';
import { posterViews } from './poster-views';

export interface BikeListPageProps {
  models: readonly PublicBikeModel[];
  locale: Locale;
  site: PublicSite;
  now: Date;
  /** Where the bike stands in each photo on show, by the photo's `src` (lib/photos/bike-box). */
  boxes: Readonly<Record<string, MaskBox | null>>;
}

/**
 * Every model as a poster of its own colour (approved drawing, 29/12): equal cards on a phone and a
 * tablet, posters side by side on a wide screen. One poster with a way to write when there are none.
 */
export function BikeListPage({ models, locale, site, now, boxes }: BikeListPageProps) {
  const t = useTranslations('bikes');
  if (models.length === 0) return <NoBikesPoster site={site} locale={locale} />;
  return (
    <PosterBoard
      title={t('title')}
      posters={posterViews(models, { locale, rates: site.rates, now, boxes, t })}
    />
  );
}
