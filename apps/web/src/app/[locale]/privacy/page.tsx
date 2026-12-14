import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { ROUTES } from '~/config/routes';
import { shopNameFor } from '~/lib/site/shop-name-for';
import { metadataLocale } from '~/lib/i18n/metadata-locale';
import { sitePageMetadata } from '~/lib/seo/site-page-metadata';
import { SiteChatDock } from '~/features/chat/components/chat-dock/site-chat-dock';
import { PrivacyPage } from '~/features/site/components/privacy-page/privacy-page';
import { getSite } from '~/lib/api/site-data';
import { pageLocale } from '~/lib/i18n/page-locale';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const locale = await metadataLocale(params);
  const t = await getTranslations({ locale, namespace: 'privacy' });
  const shop = await shopNameFor(await getSite(), locale);
  return sitePageMetadata({
    locale,
    path: ROUTES.privacy,
    title: t('title'),
    description: t('lead', { shop }),
  });
}

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const locale = await pageLocale(params);
  const site = await getSite();
  return (
    <>
      <PrivacyPage site={site} locale={locale} />
      <SiteChatDock locale={locale} />
    </>
  );
}
