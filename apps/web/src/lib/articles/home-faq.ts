import 'server-only';
import type { Locale } from '~/config/i18n';
import { loadPage } from '~/lib/api/articles-data';
import { faqItems, faqSections } from './faq-sections';
import { isWayOn } from './is-way-on';
import { plainText } from './plain-text';
import { shopValueWriter } from './shop-value-writer';

/** How many of the FAQ's questions the home page shows; the rest are on its own page. */
export const HOME_FAQ_LIMIT = 5;

/** A question of the FAQ and its answer in plain text, a string for each paragraph; a paragraph
 * that is one link and nothing else stays on the FAQ page, as words alone it leads nowhere. */
export interface HomeFaqItem {
  /** The id of the question's letter on the FAQ page (`/faq#<id>`). */
  id: string;
  question: string;
  answer: string[];
}

const FAQ_UNREADABLE = 'Home story: the FAQ could not be read';

/**
 * The first questions of the FAQ published in a language, for the home page's frame 9: never a
 * draft, and never a question whose answer has no words (a picture alone), whose ticket would open
 * on nothing. It never throws: none when the FAQ is not published in the language, or when it
 * cannot be read, which is one warning with a fixed message (the error's own may name the api's
 * address).
 */
export async function homeFaqItems(locale: Locale): Promise<HomeFaqItem[]> {
  try {
    const article = await loadPage('FAQ', locale);
    if (article === null) return [];
    const write = await shopValueWriter(article.shopValues, locale);
    return faqItems(faqSections(article.body, write))
      .map(({ id, question, answer }) => ({
        id,
        question,
        answer: plainText(
          answer.filter((block) => block.type !== 'paragraph' || !isWayOn(block)),
          write,
        )
          .split('\n')
          .filter((paragraph) => paragraph.trim() !== ''),
      }))
      .filter(({ answer }) => answer.length > 0)
      .slice(0, HOME_FAQ_LIMIT);
  } catch {
    console.warn(FAQ_UNREADABLE);
    return [];
  }
}
