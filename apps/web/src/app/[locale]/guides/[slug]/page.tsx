import type { Metadata } from 'next';
import { notFound, permanentRedirect } from 'next/navigation';
import { JsonLd } from '~/components/seo/json-ld';
import { ROUTES } from '~/config/routes';
import { PreviewBanner } from '~/features/articles/components/preview-banner/preview-banner';
import { SiteChatDock } from '~/features/chat/components/chat-dock/site-chat-dock';
import { findPageEntry, getArticleEntries, loadGuideOrPreview } from '~/lib/api/articles-data';
import { getBikeModels, getSite } from '~/lib/api/site-data';
import { withServedCover } from '~/lib/articles/guide-list';
import { guideData, guideTrail } from '~/lib/articles/guide-seo';
import { relatedGuides } from '~/lib/articles/related-guides';
import { shopValueWriter } from '~/lib/articles/shop-value-writer';
import { metadataLocale } from '~/lib/i18n/metadata-locale';
import { pageLocale } from '~/lib/i18n/page-locale';
import { articlePhotos } from '~/lib/photos/article-photos';
import { bikeBoxes } from '~/lib/photos/bike-box';
import { guideLanguagePaths } from '~/lib/seo/guide-paths';
import { sitePageMetadata } from '~/lib/seo/site-page-metadata';
import { shopNameFor } from '~/lib/site/shop-name-for';
// Last, on purpose: see front-route.tsx.
import { GuidePage } from '~/features/articles/components/guide-page/guide-page';

type Params = Promise<{ locale: string; slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const locale = await metadataLocale(params);
  const { slug } = await params;
  const guide = await loadGuideOrPreview(locale, slug);
  if (!guide || 'redirectTo' in guide) return {};
  const { article } = guide;
  const metadata = await sitePageMetadata({
    locale,
    path: ROUTES.guide(article.slug),
    title: article.title,
    description: article.description,
    languagePaths: guideLanguagePaths(article),
  });
  // A draft is for the shop's eyes only: its canonical and hreflang stay those of the live page.
  return article.preview ? { ...metadata, robots: { index: false, follow: false } } : metadata;
}

/**
 * A guide in the language of the page. A slug it used to have goes (308) to the slug it has now;
 * a slug the api does not list, or an article no longer live, is a 404. The api failing with no
 * good answer yet shows the error page, not a 404. In draft mode, the draft the cookie names is
 * shown instead (a banner over it, no structured data), live or not.
 */
export default async function Page({ params }: { params: Params }) {
  const locale = await pageLocale(params);
  const { slug } = await params;
  const guide = await loadGuideOrPreview(locale, slug);
  if (!guide) notFound();
  if ('redirectTo' in guide) permanentRedirect(`/${locale}${guide.redirectTo}`);
  const { article } = guide;
  // What is round the guide is left out, never an error, while the api does not answer.
  const [entries, site, models, writeValue] = await Promise.all([
    getArticleEntries(),
    getSite(),
    getBikeModels(),
    shopValueWriter(article.shopValues, locale),
  ]);
  const [boxes, shopName] = await Promise.all([bikeBoxes(models), shopNameFor(site, locale)]);
  const hasAboutPage = findPageEntry(entries, 'ABOUT', locale) !== undefined;
  // A draft may be the first guide of its topic, which has no page until one is live.
  const topicHasPage = entries.some(
    (entry) => entry.kind === 'GUIDE' && entry.locale === locale && entry.topic === article.topic,
  );
  const trail = await guideTrail(topicHasPage ? article.topic : null, locale);
  const data = guideData({ article, locale, trail, shopName, hasAboutPage });
  return (
    <>
      {article.preview ? (
        <PreviewBanner path={`/${locale}${ROUTES.guide(article.slug)}`} />
      ) : (
        <>
          <JsonLd data={data.breadcrumb} />
          <JsonLd data={data.posting} />
        </>
      )}
      <GuidePage
        article={article}
        photos={articlePhotos(article.photos)}
        locale={locale}
        trail={trail}
        shopName={shopName}
        hasAboutPage={hasAboutPage}
        related={relatedGuides(entries, article).map(withServedCover)}
        models={models}
        boxes={boxes}
        site={site}
        writeValue={writeValue}
      />
      <SiteChatDock locale={locale} />
    </>
  );
}
