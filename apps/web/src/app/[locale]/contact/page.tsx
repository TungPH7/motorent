import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { JsonLd } from '~/components/seo/json-ld';
import { ShopContact } from '~/features/articles/components/shop-contact/shop-contact';
import { SiteArticlePage } from '~/features/articles/components/site-article-page/site-article-page';
import { SiteChatDock } from '~/features/chat/components/chat-dock/site-chat-dock';
import { loadPageOrPreview } from '~/lib/api/articles-data';
import { getSite } from '~/lib/api/site-data';
import { articlePageMetadata, pageBreadcrumbs } from '~/lib/articles/site-page-seo';
import { metadataLocale } from '~/lib/i18n/metadata-locale';
import { pageLocale } from '~/lib/i18n/page-locale';
import { articlePhotos } from '~/lib/photos/article-photos';

const PAGE = 'CONTACT';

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
 * The Contact page from the CMS, with the shop's own details (A2's settings) after the text; a 404
 * where it is not published. In draft mode the draft is shown instead, a banner over it and no
 * structured data.
 */
export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const locale = await pageLocale(params);
  const article = await loadPageOrPreview(PAGE, locale);
  if (!article) notFound();
  const site = await getSite();
  return (
    <>
      {!article.preview && <JsonLd data={await pageBreadcrumbs(PAGE, article, locale)} />}
      <SiteArticlePage
        article={article}
        photos={articlePhotos(article.photos)}
        locale={locale}
        chatSite={site}
      >
        <ShopContact site={site} locale={locale} />
      </SiteArticlePage>
      <SiteChatDock locale={locale} />
    </>
  );
}
