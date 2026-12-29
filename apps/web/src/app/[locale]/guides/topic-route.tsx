import type { GuideTopic } from '@motorent/contracts/articles';
import { notFound } from 'next/navigation';
import { JsonLd } from '~/components/seo/json-ld';
import type { Locale } from '~/config/i18n';
import { SiteChatDock } from '~/features/chat/components/chat-dock/site-chat-dock';
import { loadGuideList } from '~/lib/articles/guide-list';
import { topicBreadcrumbs } from '~/lib/articles/guide-list-seo';
import { homeFaqItems } from '~/lib/articles/home-faq';
// Last, on purpose: see front-route.tsx.
import { TopicPage } from '~/features/articles/components/topic-page/topic-page';

export interface TopicRouteProps {
  locale: Locale;
  /** Null when the address names no topic. */
  topic: GuideTopic | null;
  page: number;
}

/**
 * A page of the guides of one topic, for /guides/topics/<topic> and its further pages. A topic the
 * site does not know, or without a guide in the language, is a 404.
 */
export async function TopicRoute({ locale, topic, page }: TopicRouteProps) {
  const list = topic && (await loadGuideList({ locale, page, topic }));
  if (topic === null || list === null) notFound();
  const questions = (await homeFaqItems(locale)).map(({ question }) => question);
  return (
    <>
      <JsonLd data={await topicBreadcrumbs(topic, locale)} />
      <TopicPage topic={topic} list={list} locale={locale} questions={questions} />
      <SiteChatDock locale={locale} />
    </>
  );
}
