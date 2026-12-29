import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { JsonLd } from '~/components/seo/json-ld';
import { serverEnv } from '~/config/env/server-env';
import { BIKE_QUERY, ROUTES } from '~/config/routes';
import { modelSummary } from '~/lib/bikes/model-summary';
import { unitMessages } from '~/lib/bikes/unit-view';
import { breadcrumbs } from '~/lib/seo/structured-data';
import { localizedUrl } from '~/lib/seo/urls';
import { metadataLocale } from '~/lib/i18n/metadata-locale';
import { sitePageMetadata } from '~/lib/seo/site-page-metadata';
import { notFound } from 'next/navigation';
import { ArticleBody } from '~/features/articles/components/article-body/article-body';
import { PreviewBanner } from '~/features/articles/components/preview-banner/preview-banner';
import { SiteChatDock } from '~/features/chat/components/chat-dock/site-chat-dock';
import { loadModelDescription } from '~/lib/api/articles-data';
import { getBikeModels, getSite } from '~/lib/api/site-data';
import { articlePhotos } from '~/lib/photos/article-photos';
import { bikeBoxes } from '~/lib/photos/bike-box';
import { otherModels } from '~/features/bikes/components/other-bikes/other-models';
import { pageLocale } from '~/lib/i18n/page-locale';
// Last, on purpose, as on the bikes page (scripts/check-stylesheets.mjs).
import { BikeDetailPage } from '~/features/bikes/components/bike-detail-page/bike-detail-page';

type Params = Promise<{ locale: string; slug: string }>;

interface PageProps {
  params: Params;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const locale = await metadataLocale(params);
  const { slug } = await params;
  const model = (await getBikeModels()).find((candidate) => candidate.slug === slug);
  if (!model) return {};
  const [t, description] = await Promise.all([
    getTranslations({ locale, namespace: 'bikes' }),
    loadModelDescription(model.slug, locale),
  ]);
  const metadata = await sitePageMetadata({
    locale,
    path: ROUTES.bike(model.slug),
    imagePath: ROUTES.bike(model.slug),
    title: model.name,
    description: description ? description.description : modelSummary(model, locale, t),
  });
  // A draft is for the shop's eyes only.
  return description?.preview ? { ...metadata, robots: { index: false, follow: false } } : metadata;
}

/**
 * A model's page, found in the list the site already holds; an unknown slug is a 404. Its CMS
 * description, when published in the language (or the draft, in draft mode), replaces the
 * sentence built from its specs. With `?bike=`, it opens at that very bike: the server reads the
 * query, so the first paint already shows it.
 */
export default async function Page({ params, searchParams }: PageProps) {
  const locale = await pageLocale(params);
  const [{ slug }, { [BIKE_QUERY]: bike }] = await Promise.all([params, searchParams]);
  const [site, models, description] = await Promise.all([
    getSite(),
    getBikeModels(),
    loadModelDescription(slug, locale),
  ]);
  const model = models.find((candidate) => candidate.slug === slug);
  if (!model) notFound();
  const boxes = await bikeBoxes([model, ...otherModels(models, model.slug)]);
  const t = await getTranslations({ locale, namespace: 'bikes' });
  const now = new Date();
  const siteUrl = serverEnv().SITE_URL;
  const trail = breadcrumbs([
    { name: t('title'), url: localizedUrl(siteUrl, locale, ROUTES.bikes) },
    { name: model.name, url: localizedUrl(siteUrl, locale, ROUTES.bike(model.slug)) },
  ]);
  return (
    <>
      <JsonLd data={trail} />
      {description?.preview && <PreviewBanner path={`/${locale}${ROUTES.bike(model.slug)}`} />}
      <BikeDetailPage
        model={model}
        models={models}
        locale={locale}
        site={site}
        now={now}
        boxes={boxes}
        bike={typeof bike === 'string' ? bike : null}
        description={description}
        descriptionBody={
          description && (
            <ArticleBody
              body={description.body}
              photos={articlePhotos(description.photos)}
              shopValues={description.shopValues}
              locale={locale}
              chatSite={site}
              // The bike photo is this page's LCP.
              prioritizeFirstImage={false}
            />
          )
        }
      />
      <SiteChatDock
        locale={locale}
        bikeName={model.name}
        bikeMessages={unitMessages(model, { locale, rates: site.rates, now, boxes, t })}
      />
    </>
  );
}
