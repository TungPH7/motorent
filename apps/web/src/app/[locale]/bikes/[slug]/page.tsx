import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { JsonLd } from '~/components/seo/json-ld';
import { serverEnv } from '~/config/env/server-env';
import { ROUTES } from '~/config/routes';
import { modelSummary } from '~/lib/bikes/model-summary';
import { breadcrumbs } from '~/lib/seo/structured-data';
import { localizedUrl } from '~/lib/seo/urls';
import { metadataLocale } from '~/lib/i18n/metadata-locale';
import { sitePageMetadata } from '~/lib/seo/site-page-metadata';
import { notFound } from 'next/navigation';
import { BikeDetailPage } from '~/features/bikes/components/bike-detail-page/bike-detail-page';
import { SiteChatDock } from '~/features/chat/components/chat-dock/site-chat-dock';
import { getBikeModels, getSite } from '~/lib/api/site-data';
import { pageLocale } from '~/lib/i18n/page-locale';

type Params = Promise<{ locale: string; slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const locale = await metadataLocale(params);
  const { slug } = await params;
  const model = (await getBikeModels()).find((candidate) => candidate.slug === slug);
  if (!model) return {};
  const t = await getTranslations({ locale, namespace: 'bikes' });
  return sitePageMetadata({
    locale,
    path: ROUTES.bike(model.slug),
    imagePath: ROUTES.bike(model.slug),
    title: model.name,
    description: modelSummary(model, locale, t),
  });
}

/** A model's page, found in the list the site already holds; an unknown slug is a 404. */
export default async function Page({ params }: { params: Params }) {
  const locale = await pageLocale(params);
  const { slug } = await params;
  const [site, models] = await Promise.all([getSite(), getBikeModels()]);
  const model = models.find((candidate) => candidate.slug === slug);
  if (!model) notFound();
  const t = await getTranslations({ locale, namespace: 'bikes' });
  const siteUrl = serverEnv().SITE_URL;
  const trail = breadcrumbs([
    { name: t('title'), url: localizedUrl(siteUrl, locale, ROUTES.bikes) },
    { name: model.name, url: localizedUrl(siteUrl, locale, ROUTES.bike(model.slug)) },
  ]);
  return (
    <>
      <JsonLd data={trail} />
      <BikeDetailPage model={model} locale={locale} rates={site.rates} now={new Date()} />
      <SiteChatDock locale={locale} bikeName={model.name} />
    </>
  );
}
