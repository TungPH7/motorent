import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { ROUTES } from '~/config/routes';
import { metadataLocale } from '~/lib/i18n/metadata-locale';
import { sitePageMetadata } from '~/lib/seo/site-page-metadata';
import { SiteChatDock } from '~/features/chat/components/chat-dock/site-chat-dock';
import { PricesPage } from '~/features/site/components/prices-page/prices-page';
import { getBikeModels, getSite } from '~/lib/api/site-data';
import { pageLocale } from '~/lib/i18n/page-locale';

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

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const locale = await pageLocale(params);
  const [site, models] = await Promise.all([getSite(), getBikeModels()]);
  return (
    <>
      <PricesPage site={site} models={models} locale={locale} />
      <SiteChatDock locale={locale} />
    </>
  );
}
