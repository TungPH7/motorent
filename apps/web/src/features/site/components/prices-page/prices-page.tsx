import type { PublicBikeModel, PublicSite } from '@motorent/contracts/public-site';
import { useTranslations } from 'next-intl';
import { PriceTable } from '~/components/bikes/price-table/price-table';
import type { Locale } from '~/config/i18n';
import { DeliveryMap } from '../delivery-map/delivery-map';
import { deliveryRuleView } from '~/lib/format/delivery';
import { formatVnd } from '~/lib/format/money';
import page from '~/styles/page.module.css';

export interface PricesPageProps {
  site: PublicSite;
  models: readonly PublicBikeModel[];
  locale: Locale;
}

/** The price of every bike by plan (§6.6.1, "Bảng giá theo gói"), delivery, and late returns. */
export function PricesPage({ site, models, locale }: PricesPageProps) {
  const t = useTranslations('prices');
  const tBikes = useTranslations('bikes');
  const delivery = deliveryRuleView(site.delivery);
  return (
    <main id="main" className={`${page.container} ${page.main} ${page.stack}`}>
      <div>
        <h1 className={page.title}>{t('title')}</h1>
        <p className={page.lead}>{t('lead')}</p>
      </div>
      {models.length > 0 ? (
        <PriceTable models={models} locale={locale} />
      ) : (
        <p>{tBikes('empty')}</p>
      )}
      {delivery && (
        <section aria-labelledby="prices-delivery" className={page.stackTight}>
          <h2 id="prices-delivery" className={page.heading}>
            {t('deliveryHeading')}
          </h2>
          <p>
            {delivery.key === 'delivery'
              ? t('delivery', {
                  freeKm: delivery.freeKm,
                  perKm: formatVnd(delivery.perKmVnd, locale),
                })
              : delivery.key === 'deliveryPaid'
                ? t('deliveryPaid', { perKm: formatVnd(delivery.perKmVnd, locale) })
                : t('deliveryAlwaysFree')}
          </p>
          {site.mapPoint !== null && delivery.key === 'delivery' && (
            <DeliveryMap
              point={site.mapPoint}
              freeDistanceMeters={site.delivery.freeDistanceMeters}
              freeKm={delivery.freeKm}
            />
          )}
        </section>
      )}
      <section aria-labelledby="prices-late" className={page.stackTight}>
        <h2 id="prices-late" className={page.heading}>
          {t('lateHeading')}
        </h2>
        <p>{t('late')}</p>
      </section>
    </main>
  );
}
