import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { JsonLd } from '~/components/seo/json-ld';
import { ROUTES } from '~/config/routes';
import { letterStamps } from '~/features/articles/components/faq-letters/letter-stamps';
import { PreviewBanner } from '~/features/articles/components/preview-banner/preview-banner';
import { SiteChatDock } from '~/features/chat/components/chat-dock/site-chat-dock';
import { getArticleEntries, guideEntriesOf, loadPageOrPreview } from '~/lib/api/articles-data';
import { getBikeModels, getSite } from '~/lib/api/site-data';
import { faqItems, faqSections } from '~/lib/articles/faq-sections';
import { plainText } from '~/lib/articles/plain-text';
import { previewPath } from '~/lib/articles/preview-path';
import { shopValueWriter } from '~/lib/articles/shop-value-writer';
import { articlePageMetadata, pageBreadcrumbs } from '~/lib/articles/site-page-seo';
import { questionContact } from '~/lib/chat/question-contact';
import { metadataLocale } from '~/lib/i18n/metadata-locale';
import { pageLocale } from '~/lib/i18n/page-locale';
import { articlePhotos } from '~/lib/photos/article-photos';
import { bikeBoxes } from '~/lib/photos/bike-box';
import { faqPage } from '~/lib/seo/structured-data';
import { shopNameFor } from '~/lib/site/shop-name-for';
// Last, on purpose: Next cuts the site's stylesheets along the order of the imports, and a page's
// large one in the middle broke the shared one up on every page (scripts/check-stylesheets.mjs).
import { FaqPage } from '~/features/articles/components/faq-letters/faq-page';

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
 * The FAQ from the CMS, its questions and answers as letters (faq-letters), told to search engines as
 * a FAQPage; a 404 where it is not published. In draft mode the draft is shown instead, a banner over
 * it and no structured data. The bikes and the guides only lend their pictures to the stamps: the page
 * does without them when they cannot be read.
 */
export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const locale = await pageLocale(params);
  const article = await loadPageOrPreview(PAGE, locale);
  if (!article) notFound();
  const [site, models, entries] = await Promise.all([
    getSite(),
    getBikeModels(),
    getArticleEntries(),
  ]);
  const stamps = letterStamps({
    models,
    boxes: await bikeBoxes(models),
    guides: guideEntriesOf(entries, locale),
  });
  const write = await shopValueWriter(article.shopValues, locale);
  const sections = faqSections(article.body, write);
  const faq = faqPage(
    faqItems(sections).map(({ question, answer }) => ({
      question,
      answer: plainText(answer, write),
    })),
  );
  return (
    <>
      {article.preview ? (
        <PreviewBanner path={`/${locale}${previewPath(article) ?? ROUTES.home}`} />
      ) : (
        <>
          <JsonLd data={await pageBreadcrumbs(PAGE, article, locale)} />
          {faq.mainEntity.length > 0 && <JsonLd data={faq} />}
        </>
      )}
      <FaqPage
        article={article}
        sections={sections}
        photos={articlePhotos(article.photos)}
        stamps={stamps}
        contact={questionContact(site, locale)}
        site={site}
        shopName={await shopNameFor(site, locale)}
        locale={locale}
      />
      <SiteChatDock locale={locale} />
    </>
  );
}
