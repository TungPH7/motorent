import { useTranslations } from 'next-intl';
import type { HomeFaqItem } from '~/lib/articles/home-faq';

/** Frame 9's words, worked out on the server. */
export interface FaqTicketsProps {
  title: string;
  /** The link to the FAQ's own page. */
  allQuestions: string;
  items: HomeFaqItem[];
}

/** Frame 9's words (spec §5.4 row 9); null without a question, so there is no frame either. */
export function useFaqTickets(items: readonly HomeFaqItem[]): FaqTicketsProps | null {
  const t = useTranslations('story.faq');
  if (items.length === 0) return null;
  return { title: t('title'), allQuestions: t('allQuestions'), items: [...items] };
}
