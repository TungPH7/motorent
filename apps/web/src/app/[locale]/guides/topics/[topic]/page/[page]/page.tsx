import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { guideListMetadata } from '~/lib/articles/guide-list-seo';
import { topicOfSlug } from '~/lib/articles/guide-topics';
import { laterPage, laterPageMetadata } from '~/lib/articles/later-page';
import { metadataLocale } from '~/lib/i18n/metadata-locale';
import { pageLocale } from '~/lib/i18n/page-locale';
import { TopicRoute } from '../../../../topic-route';

interface PageProps {
  params: Promise<{ locale: string; topic: string; page: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { topic: slug, page: segment } = await params;
  const topic = topicOfSlug(slug);
  if (topic === null) return {};
  const locale = await metadataLocale(params);
  return laterPageMetadata(segment, (page) => guideListMetadata({ locale, page, topic }));
}

/** The older guides of a topic, twelve a page; its first page is at the topic's own address. */
export default async function Page({ params }: PageProps) {
  const { topic: slug, page: segment } = await params;
  const locale = await pageLocale(params);
  const topic = topicOfSlug(slug);
  if (topic === null) notFound();
  return TopicRoute({ locale, topic, page: await laterPage(segment, { locale, topic }) });
}
