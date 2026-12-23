import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { ROUTES } from '~/config/routes';
import { SiteArticlePage } from '~/features/articles/components/site-article-page/site-article-page';
import { SiteChatDock } from '~/features/chat/components/chat-dock/site-chat-dock';
import { PrivacyPage } from '~/features/site/components/privacy-page/privacy-page';
import { loadPageOrPreview } from '~/lib/api/articles-data';
import { getSite } from '~/lib/api/site-data';
import { articlePageMetadata } from '~/lib/articles/site-page-seo';
import { metadataLocale } from '~/lib/i18n/metadata-locale';
import { pageLocale } from '~/lib/i18n/page-locale';
import { articlePhotos } from '~/lib/photos/article-photos';
import { sitePageMetadata } from '~/lib/seo/site-page-metadata';
import { shopNameFor } from '~/lib/site/shop-name-for';

const PAGE = 'PRIVACY';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const locale = await metadataLocale(params);
  const article = await loadPageOrPreview(PAGE, locale);
  if (article) return articlePageMetadata(PAGE, article, locale);
  const t = await getTranslations({ locale, namespace: 'privacy' });
  const shop = await shopNameFor(await getSite(), locale);
  return sitePageMetadata({
    locale,
    path: ROUTES.privacy,
    title: t('title'),
    description: t('lead', { shop }),
  });
}

/**
 * The privacy policy: the CMS article when there is one in the language of the page, else the
 * built-in text, which every language has. In draft mode the draft is shown instead.
 */
export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const locale = await pageLocale(params);
  const article = await loadPageOrPreview(PAGE, locale);
  return (
    <>
      {article ? (
        <SiteArticlePage
          article={article}
          photos={articlePhotos(article.photos)}
          locale={locale}
          chatSite={await getSite()}
        />
      ) : (
        <PrivacyPage site={await getSite()} locale={locale} />
      )}
      <SiteChatDock locale={locale} />
    </>
  );
}
