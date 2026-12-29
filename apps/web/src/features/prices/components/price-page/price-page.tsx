import type { PublicBikeModel, PublicSite } from '@motorent/contracts/public-site';
import { useTranslations } from 'next-intl';
import type { CSSProperties } from 'react';
import { ONE_LINE_UNITS, wordmarkUnits } from '~/components/layout/shop-wordmark/wordmark-units';
import type { Locale } from '~/config/i18n';
import { CHAT_MARKS_URL } from '~/lib/chat/chat-marks';
import { letterUnits } from '~/lib/format/ring-text';
import { writeDays } from '~/lib/prices/day-text';
import { PRICE_DAYS_START } from '~/lib/prices/price-days';
import { shopDisplayName } from '~/lib/site/shop-name';
import { DeliverySign } from '../delivery-sign/delivery-sign';
import { EmptySign } from '../empty-sign/empty-sign';
import { LateReturn } from '../late-dial/late-return';
import { lateView } from '../late-dial/late-view';
import type { ParkedBikeProps } from '../parked-bike/parked-bike';
import { PriceBoard } from '../price-board/price-board';
import { PriceDaysProvider } from '../price-days/price-days-provider';
import { PriceSign } from '../price-sign/price-sign';
import styles from './price-page.module.css';
import { preloadDigits } from './preload-digits';
import tokens from './price-tokens.module.css';
import { priceSignView, signContact } from './price-view';

/** From this many bikes the sign's rows are low on a wide screen. */
const DENSE_FROM = 4;
/** From this many the sign is taller than the scene around it. */
const TALL_FROM = 6;
/** A longer name, or one on two lines, goes under 24 px on a phone's cap. */
const LARGE_CAP_UNITS = 10;

export interface PricePageProps {
  models: readonly PublicBikeModel[];
  locale: Locale;
  site: PublicSite;
  now: Date;
  /** The bike parked by the sign on a wide screen; none without a photo. */
  bike?: ParkedBikeProps | undefined;
  /** Another one, by the delivery sign when there is no map there. */
  deliveryBike?: ParkedBikeProps | undefined;
}

/**
 * The prices page: the petrol station's sign, then the full price list, delivery and late returns
 * (approved drawings "PricesPump", 29/12).
 */
export function PricePage({ models, locale, site, now, bike, deliveryBike }: PricePageProps) {
  const t = useTranslations('priceSign');
  const tPrices = useTranslations('prices');
  const tBikes = useTranslations('bikes');
  const chat = useTranslations('chat');
  const tSite = useTranslations('site');
  const empty = models.length === 0;
  if (!empty) preloadDigits();
  const shopName = shopDisplayName(site) || tSite('fallbackName');
  const view = priceSignView(models, { locale, site, now, t });
  const contact = signContact(site, locale, {
    label: (n) => (empty ? tBikes('poster.message') : t('message', { n })),
    prefill: (n) => (empty ? chat('prefill') : t('prefill', { n })),
    call: chat('call'),
  });
  const title = tPrices('title');
  const units = wordmarkUnits(shopName);
  const capLines = letterUnits(shopName) > ONE_LINE_UNITS && units < letterUnits(shopName) ? 2 : 1;
  const frame = {
    title,
    contact,
    marks: CHAT_MARKS_URL,
    shopName,
    cap: { lines: capLines, small: capLines === 2 || units > LARGE_CAP_UNITS },
  } as const;
  return (
    <main
      id="main"
      className={`${tokens.tokens} ${styles.main}`}
      data-dense={models.length >= DENSE_FROM || undefined}
      data-tall={models.length >= TALL_FROM || undefined}
      style={
        {
          '--p-leaves': view.leafCount,
          '--p-dots': Math.floor((view.leafCount - 1) / 3),
          '--p-title-units': letterUnits(title),
          '--p-cap-units': units,
          '--p-count-units': letterUnits(
            view.words.before + writeDays(view.words.after, PRICE_DAYS_START),
          ),
        } as CSSProperties
      }
    >
      <PriceDaysProvider>
        {empty ? (
          <EmptySign {...frame} text={tBikes('empty')} />
        ) : (
          <PriceSign {...frame} view={view} bike={bike} />
        )}
        {!empty && <PriceBoard models={models} />}
        <DeliverySign site={site} locale={locale} bike={deliveryBike} />
        <LateReturn view={lateView(models, { locale, shopName, t: tPrices })} />
      </PriceDaysProvider>
    </main>
  );
}
