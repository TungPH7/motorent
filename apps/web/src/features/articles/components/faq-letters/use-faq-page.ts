import type { PublicArticle } from '@motorent/contracts/public-articles';
import { useTranslations } from 'next-intl';
import { localeSettings, type Locale } from '~/config/i18n';
import { faqItems, type FaqSections } from '~/lib/articles/faq-sections';
import { keepFrenchMarks } from '~/lib/format/french-marks';
import type { Letter } from './faq-letter';
import type { LetterStamp } from './letter-stamps';
import { postmarkDate } from './postmark-date';

/** The most questions whose answers all lie open; a longer FAQ folds its letters. */
export const FAQ_OPEN_LIMIT = 10;

export interface FaqPageInput {
  article: PublicArticle;
  /** The body as groups of questions (lib/articles/faq-sections). */
  sections: FaqSections;
  /** The pictures the letters' stamps take in turn (letter-stamps); empty without any. */
  stamps: readonly LetterStamp[];
  locale: Locale;
}

/** A part of the list on top: the questions of a group, or the groups themselves. */
export interface FaqLinks {
  title: { id: string; text: string } | null;
  links: { id: string; text: string; isGroup: boolean }[];
}

/** The words of the FAQ, its letters in their places and the list that leads to them. */
export function useFaqPage({ article, sections, stamps, locale }: FaqPageInput) {
  const t = useTranslations('faq');
  const town = useTranslations('story.guides')('place');
  const spaced = (text: string) => keepFrenchMarks(text, locale);
  const places = new Map(faqItems(sections).map(({ id }, place) => [id, place]));
  const isLong = places.size > FAQ_OPEN_LIMIT;

  const groups = sections.groups.map(({ id, title, intro, items }) => ({
    title: id === null || title === null ? null : { id, text: spaced(title) },
    intro,
    letters: items.map((item): Letter => {
      const place = places.get(item.id) ?? 0;
      return {
        ...item,
        question: spaced(item.question),
        place,
        stamp: stamps[place % stamps.length] ?? null,
      };
    }),
  }));
  const questions = (letters: readonly Letter[]) =>
    letters.map(({ id, question }) => ({ id, text: question, isGroup: false }));
  const list: FaqLinks[] = isLong
    ? [
        {
          title: null,
          links: groups.flatMap(({ title, letters }) =>
            title ? [{ ...title, isGroup: true }] : questions(letters),
          ),
        },
      ]
    : groups.map(({ title, letters }) => ({ title, links: questions(letters) }));

  return {
    title: spaced(t('title')),
    name: spaced(article.title),
    about: article.description,
    listLabel: t('list'),
    list,
    groups,
    isLong,
    postmark: {
      place: town.toLocaleUpperCase(localeSettings[locale].languageTag),
      date: postmarkDate(article.publishedAt, locale),
    },
  };
}
