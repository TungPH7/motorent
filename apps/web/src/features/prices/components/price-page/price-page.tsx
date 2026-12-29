import type { PublicBikeModel, PublicSite } from '@motorent/contracts/public-site';
import { useTranslations } from 'next-intl';
import type { CSSProperties, ReactNode } from 'react';
import { ONE_LINE_UNITS, wordmarkUnits } from '~/components/layout/shop-wordmark/wordmark-units';
import type { Locale } from '~/config/i18n';
import { CHAT_MARKS_URL } from '~/lib/chat/chat-marks';
import { letterUnits } from '~/lib/format/ring-text';
import { writeDays } from '~/lib/prices/day-text';
import { PRICE_DAYS_START } from '~/lib/prices/price-days';
import { shopDisplayName } from '~/lib/site/shop-name';
import { EmptySign } from '../empty-sign/empty-sign';
import type { ParkedBikeProps } from '../parked-bike/parked-bike';
import { PriceSign } from '../price-sign/price-sign';
import styles from './price-page.module.css';
import tokens from './price-tokens.module.css';
import { priceSignView, signContact } from './price-view';

/** From this many bikes the sign's rows are low on a wide screen. */
const DENSE_FROM = 4;
/** From this many the sign is taller than the scene around it. */
const TALL_FROM = 6;

export interface PricePageProps {
  models: readonly PublicBikeModel[];
  locale: Locale;
  site: PublicSite;
  now: Date;
  /** The bike parked by the sign on a wide screen; none without a photo. */
  bike?: ParkedBikeProps | undefined;
  /** The page under the sign. */
  children?: ReactNode;
}

/** The prices page: the petrol station's sign, then everything a price depends on. */
export function PricePage({ models, locale, site, now, bike, children }: PricePageProps) {
  const t = useTranslations('priceSign');
  const tPrices = useTranslations('prices');
  const tBikes = useTranslations('bikes');
  const chat = useTranslations('chat');
  const tSite = useTranslations('site');
  const empty = models.length === 0;
  const shopName = shopDisplayName(site) || tSite('fallbackName');
  const view = priceSignView(models, { locale, site, now, t });
  const contact = signContact(site, locale, {
    label: (n) => (empty ? tBikes('poster.message') : t('message', { n })),
    prefill: (n) => (empty ? chat('prefill') : t('prefill', { n })),
    call: chat('call'),
  });
  const title = tPrices('title');
  const units = wordmarkUnits(shopName);
  const frame = {
    title,
    contact,
    marks: CHAT_MARKS_URL,
    shopName,
    capLines: letterUnits(shopName) > ONE_LINE_UNITS && units < letterUnits(shopName) ? 2 : 1,
  } as const;
  return (
    <main
      id="main"
      className={`${tokens.tokens} ${styles.main}`}
      data-dense={models.length >= DENSE_FROM || undefined}
      data-tall={models.length >= TALL_FROM || undefined}
      style={
        {
          '--price-leaves': view.leafCount,
          '--price-dots': Math.floor((view.leafCount - 1) / 3),
          '--price-title-units': letterUnits(title),
          '--price-cap-units': units,
          '--price-count-units': letterUnits(
            view.words.before + writeDays(view.words.after, PRICE_DAYS_START),
          ),
        } as CSSProperties
      }
    >
      {empty ? (
        <EmptySign {...frame} text={tBikes('empty')} />
      ) : (
        <PriceSign {...frame} view={view} bike={bike} />
      )}
      {children}
    </main>
  );
}
