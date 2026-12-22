import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { ROUTES } from '~/config/routes';
import { GuideListPage } from '~/features/articles/components/guide-list-page/guide-list-page';
import { SiteChatDock } from '~/features/chat/components/chat-dock/site-chat-dock';
import { getGuideEntriesOrThrow, guideEntriesOf } from '~/lib/api/articles-data';
import { metadataLocale } from '~/lib/i18n/metadata-locale';
import { pageLocale } from '~/lib/i18n/page-locale';
import { sitePageMetadata } from '~/lib/seo/site-page-metadata';
import { guideListLanguagePaths } from '~/lib/seo/guide-paths';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const locale = await metadataLocale(params);
  const entries = await getGuideEntriesOrThrow();
  if (guideEntriesOf(entries, locale).length === 0) return {};
  const t = await getTranslations({ locale, namespace: 'guides' });
  return sitePageMetadata({
    locale,
    path: ROUTES.guides,
    title: t('title'),
    description: t('description'),
    languagePaths: guideListLanguagePaths(entries),
  });
}

/**
 * The guides of the language; none published in it is a 404 (the nav link is not shown either). A
 * list the api has never answered is the error page instead.
 */
export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const locale = await pageLocale(params);
  const entries = guideEntriesOf(await getGuideEntriesOrThrow(), locale);
  if (entries.length === 0) notFound();
  return (
    <>
      <GuideListPage entries={entries} />
      <SiteChatDock locale={locale} />
    </>
  );
}
