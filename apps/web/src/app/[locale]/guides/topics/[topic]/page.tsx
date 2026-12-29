import type { Metadata } from 'next';
import { guideListMetadata } from '~/lib/articles/guide-list-seo';
import { topicOfSlug } from '~/lib/articles/guide-topics';
import { metadataLocale } from '~/lib/i18n/metadata-locale';
import { pageLocale } from '~/lib/i18n/page-locale';
import { TopicRoute } from '../../topic-route';

interface PageProps {
  params: Promise<{ locale: string; topic: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const topic = topicOfSlug((await params).topic);
  return topic === null
    ? {}
    : guideListMetadata({ locale: await metadataLocale(params), page: 1, topic });
}

/** The guides of one topic, by its address in English: the same in every language. */
export default async function Page({ params }: PageProps) {
  const locale = await pageLocale(params);
  return TopicRoute({ locale, topic: topicOfSlug((await params).topic), page: 1 });
}
