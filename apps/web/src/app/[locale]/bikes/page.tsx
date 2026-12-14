import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { ROUTES } from '~/config/routes';
import { metadataLocale } from '~/lib/i18n/metadata-locale';
import { sitePageMetadata } from '~/lib/seo/site-page-metadata';
import { BikeListPage } from '~/features/bikes/components/bike-list-page/bike-list-page';
import { SiteChatDock } from '~/features/chat/components/chat-dock/site-chat-dock';
import { getBikeModels, getSite } from '~/lib/api/site-data';
import { pageLocale } from '~/lib/i18n/page-locale';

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
  return (
    <>
      <BikeListPage models={models} locale={locale} rates={site.rates} now={new Date()} />
      <SiteChatDock locale={locale} />
    </>
  );
}
