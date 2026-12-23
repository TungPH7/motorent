import type { Metadata } from 'next';
import { getSite } from '~/lib/api/site-data';
import { getTranslations } from 'next-intl/server';
import { notFound, permanentRedirect } from 'next/navigation';
import { JsonLd } from '~/components/seo/json-ld';
import { serverEnv } from '~/config/env/server-env';
import { ROUTES } from '~/config/routes';
import { PreviewBanner } from '~/features/articles/components/preview-banner/preview-banner';
import { GuidePage } from '~/features/articles/components/guide-page/guide-page';
import { SiteChatDock } from '~/features/chat/components/chat-dock/site-chat-dock';
import { loadGuideOrPreview } from '~/lib/api/articles-data';
import { metadataLocale } from '~/lib/i18n/metadata-locale';
import { pageLocale } from '~/lib/i18n/page-locale';
import { articlePhotos } from '~/lib/photos/article-photos';
import { guideLanguagePaths } from '~/lib/seo/guide-paths';
import { sitePageMetadata } from '~/lib/seo/site-page-metadata';
import { breadcrumbs } from '~/lib/seo/structured-data';
import { localizedUrl } from '~/lib/seo/urls';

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
  const site = await getSite();
  const t = await getTranslations({ locale, namespace: 'guides' });
  const siteUrl = serverEnv().SITE_URL;
  const path = ROUTES.guide(article.slug);
  const trail = breadcrumbs([
    { name: t('title'), url: localizedUrl(siteUrl, locale, ROUTES.guides) },
    { name: article.title, url: localizedUrl(siteUrl, locale, ROUTES.guide(article.slug)) },
  ]);
  return (
    <>
      {article.preview ? <PreviewBanner path={`/${locale}${path}`} /> : <JsonLd data={trail} />}
      <GuidePage
        article={article}
        photos={articlePhotos(article.photos)}
        locale={locale}
        chatSite={site}
      />
      <SiteChatDock locale={locale} />
    </>
  );
}
