import type { GuideTopic } from '@motorent/contracts/articles';
import { useTranslations } from 'next-intl';
import type { Locale } from '~/config/i18n';
import { ROUTES } from '~/config/routes';
import type { GuideList } from '~/lib/articles/guide-list';
import { topicCounts } from '~/lib/articles/guide-topics';
import type { HomeFaqItem } from '~/lib/articles/home-faq';
import { guideCard, topicLink } from '../paper/guide-card';

/** How many questions of the FAQ a topic's page answers. */
const QUICK_ANSWERS = 2;

export interface TopicPageProps {
  topic: GuideTopic;
  list: GuideList;
  locale: Locale;
  /** The FAQ's questions, the first in front; none when there is no FAQ in the language. */
  questions: readonly Pick<HomeFaqItem, 'id' | 'question'>[];
}

/** The words, the guides and the ways on of a topic's page. */
export function useTopicPage({ topic, list, locale, questions }: TopicPageProps) {
  const t = useTranslations('guides');
  const nav = useTranslations('nav');
  return {
    name: t(`topics.${topic}.name`),
    /** What the topic is about; a later page says which one it is instead. */
    about:
      list.page === 1
        ? t(`topics.${topic}.intro`)
        : t('pageOf', { page: list.page, pages: list.pages }),
    trailLabel: t('breadcrumb'),
    trail: [
      { name: nav('home'), href: ROUTES.home },
      { name: t('title'), href: ROUTES.guides },
    ],
    guides: list.items.map((entry) => guideCard(entry, locale, t)),
    quickAnswers: {
      title: t('quickAnswers'),
      questions: questions.slice(0, QUICK_ANSWERS).map(({ id, question }) => ({
        question,
        href: `${ROUTES.faq}#${id}`,
      })),
    },
    moreTopics: {
      title: t('moreTopics'),
      topics: topicCounts(list.guides)
        .filter((other) => other.topic !== topic)
        .map((other) => topicLink(other.topic, t)),
    },
  };
}
