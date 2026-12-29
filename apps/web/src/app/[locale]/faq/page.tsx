import type { Metadata } from 'next';
import { getSite } from '~/lib/api/site-data';
import { notFound } from 'next/navigation';
import { JsonLd } from '~/components/seo/json-ld';
import { FaqBody } from '~/features/articles/components/faq-body/faq-body';
import { SiteArticlePage } from '~/features/articles/components/site-article-page/site-article-page';
import { SiteChatDock } from '~/features/chat/components/chat-dock/site-chat-dock';
import { loadPageOrPreview } from '~/lib/api/articles-data';
import { faqItems, faqSections } from '~/lib/articles/faq-sections';
import { plainText } from '~/lib/articles/plain-text';
import { shopValueWriter } from '~/lib/articles/shop-value-writer';
import { articlePageMetadata, pageBreadcrumbs } from '~/lib/articles/site-page-seo';
import { metadataLocale } from '~/lib/i18n/metadata-locale';
import { pageLocale } from '~/lib/i18n/page-locale';
import { articlePhotos } from '~/lib/photos/article-photos';
import { faqPage } from '~/lib/seo/structured-data';

const PAGE = 'FAQ';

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
 * The FAQ from the CMS: each level-2 heading is a question that opens on its answer, and the page
 * says so to search engines as a FAQPage; a 404 where it is not published. In draft mode the draft
 * is shown instead, a banner over it and no structured data.
 */
export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const locale = await pageLocale(params);
  const article = await loadPageOrPreview(PAGE, locale);
  if (!article) notFound();
  const site = await getSite();
  const write = await shopValueWriter(article.shopValues, locale);
  const photos = articlePhotos(article.photos);
  const sections = faqSections(article.body, write);
  const items = faqItems(sections);
  const faq = faqPage(
    items.map((item) => ({ question: item.question, answer: plainText(item.answer, write) })),
  );
  return (
    <>
      {!article.preview && (
        <>
          <JsonLd data={await pageBreadcrumbs(PAGE, article, locale)} />
          {faq.mainEntity.length > 0 && <JsonLd data={faq} />}
        </>
      )}
      <SiteArticlePage
        article={article}
        photos={photos}
        locale={locale}
        chatSite={site}
        body={
          <FaqBody
            intro={sections.intro}
            items={items}
            photos={photos}
            shopValues={article.shopValues}
            locale={locale}
            chatSite={site}
          />
        }
      />
      <SiteChatDock locale={locale} />
    </>
  );
}
