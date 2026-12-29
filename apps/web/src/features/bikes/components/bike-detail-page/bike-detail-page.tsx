import type { PublicArticle } from '@motorent/contracts/public-articles';
import type { PublicBikeModel, PublicSite } from '@motorent/contracts/public-site';
import type { ReactNode } from 'react';
import type { Locale } from '~/config/i18n';
import type { MaskBox } from '~/lib/photos/mask-box';
// The posters' parts, which the bikes page shares, come before this page's own: Next cuts the
// stylesheets by the order of the imports (next.config.ts, scripts/check-stylesheets.mjs).
import posterTokens from '../poster-board/poster-tokens.module.css';
import { UnitStage } from '../unit-stage/unit-stage';
import tokens from './detail-tokens.module.css';
import styles from './bike-detail-page.module.css';
import { PriceBars } from '../price-bars/price-bars';
import { SpecNumbers } from '../spec-numbers/spec-numbers';
import { BikeAbout } from '../bike-about/bike-about';
import { OtherBikes } from '../other-bikes/other-bikes';
import { useBikeDetail } from './use-bike-detail';

export interface BikeDetailPageProps {
  model: PublicBikeModel;
  /** Every model of the shop in its order: for the poster's colour, and for the other bikes. */
  models: readonly PublicBikeModel[];
  locale: Locale;
  /** For the rates, and for the button that asks for a bike. */
  site: PublicSite;
  now: Date;
  /** Where the bike stands in each photo on show, by the photo's `src` (lib/photos/bike-box). */
  boxes: Readonly<Record<string, MaskBox | null>>;
  /** The plate the page is opened at (`?bike=`); a plate of no bike of the model is ignored. */
  bike: string | null;
  /** The model's published description (or its draft in preview), when the CMS has one. */
  description: PublicArticle | null;
  /** The description's body, drawn by the page: a feature does not import another. */
  descriptionBody: ReactNode;
}

/**
 * One model (approved drawings "BikePaint", 29/12): the poster where a guest picks one of its
 * bikes, the prices, how it rides and its numbers, what the shop writes about it, and the shop's
 * other bikes.
 */
export function BikeDetailPage({ description, descriptionBody, ...props }: BikeDetailPageProps) {
  const { model, models, locale, site, now, boxes } = props;
  const stage = useBikeDetail(props);
  const { rates } = site;
  return (
    <main id="main" className={`${posterTokens.tokens} ${tokens.tokens} ${styles.main}`}>
      <UnitStage view={stage} />
      <PriceBars model={model} locale={locale} rates={rates} now={now} />
      <SpecNumbers model={model} />
      <BikeAbout model={model} description={description}>
        {descriptionBody}
      </BikeAbout>
      <OtherBikes
        models={models}
        slug={model.slug}
        locale={locale}
        rates={rates}
        now={now}
        boxes={boxes}
      />
    </main>
  );
}
