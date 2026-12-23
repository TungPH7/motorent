import type { Metadata } from 'next';
import { getSite } from '~/lib/api/site-data';
import { getTranslations } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { JsonLd } from '~/components/seo/json-ld';
import { SiteArticlePage } from '~/features/articles/components/site-article-page/site-article-page';
import { SiteChatDock } from '~/features/chat/components/chat-dock/site-chat-dock';
import { loadPageOrPreview } from '~/lib/api/articles-data';
import { articlePageMetadata, pageBreadcrumbs } from '~/lib/articles/site-page-seo';
import { metadataLocale } from '~/lib/i18n/metadata-locale';
import { pageLocale } from '~/lib/i18n/page-locale';
import { articlePhotos } from '~/lib/photos/article-photos';

const PAGE = 'TERMS';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const locale = await metadataLocale(params);
  const article = await loadPageOrPreview(PAGE, locale);
  return article ? articlePageMetadata(PAGE, article, locale) : {};
}

/**
 * The rental terms from the CMS, with a note above them that the contract signed at the shop is the
 * Vietnamese–English one; a 404 where they are not published. In draft mode the draft is shown
 * instead, a banner over it and no structured data.
 */
export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const locale = await pageLocale(params);
  const article = await loadPageOrPreview(PAGE, locale);
  if (!article) notFound();
  const [t, site] = await Promise.all([
    getTranslations({ locale, namespace: 'pages.terms' }),
    getSite(),
  ]);
  return (
    <>
      {!article.preview && <JsonLd data={await pageBreadcrumbs(PAGE, article, locale)} />}
      <SiteArticlePage
        article={article}
        photos={articlePhotos(article.photos)}
        locale={locale}
        chatSite={site}
        note={<p>{t('signedNote')}</p>}
      />
      <SiteChatDock locale={locale} />
    </>
  );
}
