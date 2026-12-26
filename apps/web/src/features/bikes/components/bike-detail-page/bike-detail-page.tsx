import type { PublicArticle } from '@motorent/contracts/public-articles';
import type { PublicBikeModel, Rates } from '@motorent/contracts/public-site';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { LivingPhoto } from '~/components/bikes/living-photo/living-photo';
import type { Locale } from '~/config/i18n';
import { ROUTES } from '~/config/routes';
import { Link } from '~/i18n/navigation';
import { modelSummary } from '~/lib/bikes/model-summary';
import { offeredPlans } from '~/lib/bikes/plans';
import { availabilityView } from '~/lib/format/availability';
import { formatEstimate, formatVnd } from '~/lib/format/money';
import { modelPhotos } from '~/lib/photos/model-photos';
import page from '~/styles/page.module.css';
import styles from './bike-detail-page.module.css';
import { knownSpecs } from './use-bike-detail';

/** A gallery photo's width: most of a phone's screen, a fixed share of the content on desktop. */
const GALLERY_IMAGE_SIZES = '(min-width: 48rem) 32rem, 85vw';

export interface BikeDetailPageProps {
  model: PublicBikeModel;
  locale: Locale;
  rates: Rates | null;
  now: Date;
  /** The model's published description (or its draft in preview), when the CMS has one. */
  description: PublicArticle | null;
  /** The description's body, drawn by the page (a feature does not import another): after the prices. */
  descriptionBody: ReactNode;
}

/** One model: photos, today's status, the plans it is rented by, the deposit and its specs. */
export function BikeDetailPage({
  model,
  locale,
  rates,
  now,
  description,
  descriptionBody,
}: BikeDetailPageProps) {
  const t = useTranslations('bikes');
  const status = availabilityView(model.availability, locale);
  const photos = modelPhotos(model);
  const plans = offeredPlans(model);
  const specs = knownSpecs(model);
  return (
    <main id="main" className={`${page.container} ${page.main} ${page.stack}`}>
      <Link href={ROUTES.bikes} className={page.textLink}>
        {t('back')}
      </Link>
      <div>
        <h1 className={page.title}>{model.name}</h1>
        <p className={styles.kind}>{t(`types.${model.type}`)}</p>
        <p className={styles.status} data-tone={status.tone}>
          {t(`status.${status.key}`, status.values)}
        </p>
      </div>
      {photos.length > 0 && (
        // Scrolls sideways when the photos are wider than the screen: reachable by keyboard.
        <ul role="list" className={styles.gallery} tabIndex={0} aria-label={t('photos')}>
          {photos.map(({ src, depthSrc }, index) => (
            <li key={src} className={styles.frame}>
              <LivingPhoto
                src={src}
                // One living photo a page (one WebGL context): the first photo only.
                depthSrc={index === 0 ? depthSrc : null}
                alt={t('photoAlt', { model: model.name, n: index + 1, count: photos.length })}
                // The first photo is the LCP: fetched at once, but with no preload, which would
                // take the connection the stylesheets need before the first paint.
                priority={index === 0}
                sizes={GALLERY_IMAGE_SIZES}
                className={styles.photo}
                // A sideways swipe scrolls the gallery; the bike moves by tilt and breathing.
                inScroller
              />
            </li>
          ))}
        </ul>
      )}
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
                  {formatVnd(plan.vnd, locale)}
                  {estimate && <span className={styles.estimate}> {estimate}</span>}
                </dd>
              </div>
            );
          })}
          <div className={styles.fact}>
            <dt>{t('deposit')}</dt>
            <dd>{model.depositVnd > 0 ? formatVnd(model.depositVnd, locale) : t('depositNone')}</dd>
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
    </main>
  );
}
