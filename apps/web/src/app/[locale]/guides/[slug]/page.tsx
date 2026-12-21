import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { notFound, permanentRedirect } from 'next/navigation';
import { JsonLd } from '~/components/seo/json-ld';
import { serverEnv } from '~/config/env/server-env';
import { ROUTES } from '~/config/routes';
import { GuidePage } from '~/features/articles/components/guide-page/guide-page';
import { SiteChatDock } from '~/features/chat/components/chat-dock/site-chat-dock';
import { loadGuide } from '~/lib/api/articles-data';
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
  const guide = await loadGuide(locale, slug);
  if (!guide || 'redirectTo' in guide) return {};
  const { article } = guide;
  return sitePageMetadata({
    locale,
    path: ROUTES.guide(article.slug),
    title: article.title,
    description: article.description,
    languagePaths: guideLanguagePaths(article),
  });
}

/**
 * A guide in the language of the page. A slug it used to have goes (308) to the slug it has now;
 * a slug the api does not list, or an article no longer live, is a 404. The api failing with no
 * good answer yet shows the error page, not a 404.
 */
export default async function Page({ params }: { params: Params }) {
  const locale = await pageLocale(params);
  const { slug } = await params;
  const guide = await loadGuide(locale, slug);
  if (!guide) notFound();
  if ('redirectTo' in guide) permanentRedirect(`/${locale}${guide.redirectTo}`);
  const { article } = guide;
  const t = await getTranslations({ locale, namespace: 'guides' });
  const siteUrl = serverEnv().SITE_URL;
  const trail = breadcrumbs([
    { name: t('title'), url: localizedUrl(siteUrl, locale, ROUTES.guides) },
    { name: article.title, url: localizedUrl(siteUrl, locale, ROUTES.guide(article.slug)) },
  ]);
  return (
    <>
      <JsonLd data={trail} />
      <GuidePage article={article} photos={articlePhotos(article.photos)} locale={locale} />
      <SiteChatDock locale={locale} />
    </>
  );
}
