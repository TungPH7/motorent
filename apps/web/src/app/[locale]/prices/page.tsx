import type { PublicBikeModel } from '@motorent/contracts/public-site';
import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { ROUTES } from '~/config/routes';
import { metadataLocale } from '~/lib/i18n/metadata-locale';
import { sitePageMetadata } from '~/lib/seo/site-page-metadata';
import { SiteChatDock } from '~/features/chat/components/chat-dock/site-chat-dock';
import { posterBikeStyle } from '~/features/bikes/components/poster-bike/poster-bike-style';
import { preloadDigits } from '~/features/prices/components/price-page/preload-digits';
import { PRICE_SIGN_ID } from '~/features/prices/components/price-sign/price-sign-id';
import { getBikeModels, getSite } from '~/lib/api/site-data';
import { heroModel } from '~/lib/bikes/hero-model';
import { pageLocale } from '~/lib/i18n/page-locale';
import { bikeBoxes } from '~/lib/photos/bike-box';
import { modelPhotos } from '~/lib/photos/model-photos';
// Last, on purpose, as on the bikes page: Next cuts the stylesheets along the order of the imports
// (scripts/check-stylesheets.mjs).
import { PricePage } from '~/features/prices/components/price-page/price-page';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const locale = await metadataLocale(params);
  const t = await getTranslations({ locale, namespace: 'prices' });
  return sitePageMetadata({
    locale,
    path: ROUTES.prices,
    title: t('title'),
    description: t('lead'),
  });
}

/** A bike cut out as on its poster, to park by a sign; none without a photo. */
async function parkedBike(model: PublicBikeModel | null | undefined) {
  const [photo] = model ? modelPhotos(model) : [];
  if (!model || !photo) return undefined;
  const boxes = await bikeBoxes([{ photos: model.photos, units: [] }]);
  const box = boxes[photo.src] ?? null;
  return {
    src: photo.src,
    style: posterBikeStyle(photo, box),
    cutOut: box !== null && photo.depthSrc !== null,
  };
}

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  // Before anything is waited for: React sends the preloads with the first bytes, and one asked for
  // after the bikes have come is in no header and no tag, so the leaves stayed blank.
  preloadDigits();
  const locale = await pageLocale(params);
  const [site, models] = await Promise.all([getSite(), getBikeModels()]);
  // By the price sign the bike the home page falls back to; by the delivery sign the next one.
  const signBike = heroModel(models);
  const nextBike = models.find((model) => model !== signBike && modelPhotos(model).length > 0);
  return (
    <>
      <PricePage
        models={models}
        locale={locale}
        site={site}
        now={new Date()}
        bike={await parkedBike(signBike)}
        deliveryBike={site.mapPoint === null ? await parkedBike(nextBike) : undefined}
      />
      <SiteChatDock locale={locale} giveWayTo={PRICE_SIGN_ID} leaveNone />
    </>
  );
}
