import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { ROUTES } from '~/config/routes';
import { metadataLocale } from '~/lib/i18n/metadata-locale';
import { sitePageMetadata } from '~/lib/seo/site-page-metadata';
import { SiteChatDock } from '~/features/chat/components/chat-dock/site-chat-dock';
import { getBikeModels, getSite } from '~/lib/api/site-data';
import { pageLocale } from '~/lib/i18n/page-locale';
import { bikeBoxes } from '~/lib/photos/bike-box';
// Last, on purpose: Next cuts the site's stylesheets along the order of the imports, and the posters'
// large one in the middle broke the shared one up on every page (scripts/check-stylesheets.mjs).
import { BikeListPage } from '~/features/bikes/components/bike-list-page/bike-list-page';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const locale = await metadataLocale(params);
  const t = await getTranslations({ locale, namespace: 'bikes' });
  return sitePageMetadata({
    locale,
    path: ROUTES.bikes,
    title: t('title'),
    description: t('lead'),
  });
}

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const locale = await pageLocale(params);
  const [site, models] = await Promise.all([getSite(), getBikeModels()]);
  const boxes = await bikeBoxes(models);
  return (
    <>
      <BikeListPage models={models} locale={locale} site={site} now={new Date()} boxes={boxes} />
      {/* With no bike to show, the page itself is an invitation to write. */}
      {models.length > 0 && <SiteChatDock locale={locale} />}
    </>
  );
}
