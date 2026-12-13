import type { PublicBikeModel, Rates } from '@motorent/contracts/public-site';
import Image from 'next/image';
import { useTranslations } from 'next-intl';
import type { Locale } from '~/config/i18n';
import { ROUTES } from '~/config/routes';
import { Link } from '~/i18n/navigation';
import { availabilityView } from '~/lib/format/availability';
import { formatEstimate, formatVnd } from '~/lib/format/money';
import { modelPhotoPaths } from '~/lib/photos/model-photos';
import styles from './model-card.module.css';

/** The card's photo width at each layout: one column, two, then the content width's share. */
const CARD_IMAGE_SIZES = '(min-width: 72rem) 22rem, (min-width: 40rem) 45vw, 100vw';

export interface ModelCardProps {
  model: PublicBikeModel;
  locale: Locale;
  rates: Rates | null;
  now: Date;
  /** 2 on the bike list, 3 under a section heading of the home page. */
  headingLevel: 2 | 3;
}

/** A model in a grid: photo, name, kind, today's status in words, and its day price. */
export function ModelCard({ model, locale, rates, now, headingLevel }: ModelCardProps) {
  const t = useTranslations('bikes');
  const status = availabilityView(model.availability, locale);
  const cover = modelPhotoPaths(model)[0] ?? null;
  const estimate = formatEstimate(model.dayVnd, locale, rates, now);
  const Heading = headingLevel === 2 ? 'h2' : 'h3';
  return (
    <article className={styles.card}>
      <Link href={ROUTES.bike(model.slug)} className={styles.link}>
        <div className={styles.frame} data-frame="photo">
          {cover && (
            // The name is right below: the photo adds nothing a screen reader needs.
            <Image src={cover} alt="" fill sizes={CARD_IMAGE_SIZES} className={styles.photo} />
          )}
        </div>
        <div className={styles.body}>
          <Heading className={styles.name}>{model.name}</Heading>
          <p className={styles.kind}>{t(`types.${model.type}`)}</p>
          <p className={styles.status} data-tone={status.tone}>
            {t(`status.${status.key}`, status.values)}
          </p>
          <p className={styles.price}>
            <span>{t('fromPerDay', { price: formatVnd(model.dayVnd, locale) })}</span>
            {estimate && <span className={styles.estimate}>{estimate}</span>}
          </p>
        </div>
      </Link>
    </article>
  );
}
