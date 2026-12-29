import type { PublicArticle } from '@motorent/contracts/public-articles';
import type { PublicBikeModel, PublicSite } from '@motorent/contracts/public-site';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import type { Locale } from '~/config/i18n';
import { modelSummary } from '~/lib/bikes/model-summary';
import { offeredPlans } from '~/lib/bikes/plans';
import type { PosterPalette } from '~/lib/bikes/poster-order';
import { formatEstimate, formatVnd } from '~/lib/format/money';
import type { MaskBox } from '~/lib/photos/mask-box';
import { shopDisplayName } from '~/lib/site/shop-name';
import page from '~/styles/page.module.css';
import tokens from '../poster-board/poster-tokens.module.css';
import { stageView } from '../unit-stage/stage-view';
import { UnitStage } from '../unit-stage/unit-stage';
import styles from './bike-detail-page.module.css';
import { knownSpecs } from './use-bike-detail';

export interface BikeDetailPageProps {
  model: PublicBikeModel;
  /** The colour of the model's poster on the bikes page. */
  palette: PosterPalette;
  locale: Locale;
  /** For the rates, and for the button that asks for a bike. */
  site: PublicSite;
  now: Date;
  /** Where the bike stands in each of the model's photos on show (lib/photos/bike-box). */
  boxes: Readonly<Record<string, MaskBox | null>>;
  /** The plate the page is opened at (`?bike=`); a plate of no bike of the model is ignored. */
  bike: string | null;
  /** The model's published description (or its draft in preview), when the CMS has one. */
  description: PublicArticle | null;
  /** The description's body, drawn by the page (a feature does not import another): after the prices. */
  descriptionBody: ReactNode;
}

/**
 * One model: the poster where a guest picks one of its bikes, then the plans it is rented by, the
 * deposit and its specs.
 */
export function BikeDetailPage({
  model,
  palette,
  locale,
  site,
  now,
  boxes,
  bike,
  description,
  descriptionBody,
}: BikeDetailPageProps) {
  const t = useTranslations('bikes');
  const chat = useTranslations('chat');
  const siteWords = useTranslations('site');
  const { rates } = site;
  const stage = stageView(model, {
    locale,
    rates,
    now,
    boxes,
    t,
    site,
    chat,
    shopName: shopDisplayName(site) || siteWords('fallbackName'),
    palette,
    bike,
  });
  const plans = offeredPlans(model);
  const specs = knownSpecs(model);
  return (
    <main id="main" className={`${tokens.tokens} ${styles.main}`}>
      <UnitStage view={stage} />
      <div className={`${page.container} ${page.main} ${page.stack}`}>
        <p className={page.lead}>
          {description ? description.description : modelSummary(model, locale, t)}
        </p>
        <section aria-labelledby="bike-plans" className={styles.section}>
          <h2 id="bike-plans" className={page.heading}>
            {t('plansHeading')}
          </h2>
          <dl className={styles.facts}>
            {plans.map((plan) => {
              const estimate = formatEstimate(plan.vnd, locale, rates, now);
              return (
                <div key={plan.key} className={styles.fact}>
                  <dt>{t(`plans.${plan.key}`)}</dt>
                  <dd>
                    {formatVnd(plan.vnd)}
                    {estimate && <span className={styles.estimate}> {estimate}</span>}
                  </dd>
                </div>
              );
            })}
            <div className={styles.fact}>
              <dt>{t('deposit')}</dt>
              <dd>{model.depositVnd > 0 ? formatVnd(model.depositVnd) : t('depositNone')}</dd>
            </div>
          </dl>
        </section>
        {description && (
          <section aria-labelledby="bike-about" className={styles.section}>
            <h2 id="bike-about" className={page.heading}>
              {t('aboutHeading')}
            </h2>
            {descriptionBody}
          </section>
        )}
        {specs.length > 0 && (
          <section aria-labelledby="bike-specs" className={styles.section}>
            <h2 id="bike-specs" className={page.heading}>
              {t('specsHeading')}
            </h2>
            <dl className={styles.facts}>
              {specs.map((spec) => (
                <div key={spec.key} className={styles.fact}>
                  <dt>{t(`specs.${spec.key}`)}</dt>
                  <dd>{t(`specValues.${spec.key}`, { value: spec.value })}</dd>
                </div>
              ))}
            </dl>
          </section>
        )}
      </div>
    </main>
  );
}
