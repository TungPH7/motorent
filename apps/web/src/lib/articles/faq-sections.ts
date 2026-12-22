import type { ArticleBlock, ArticleBody } from '@motorent/contracts/article-body';
import type { ShopValueRef } from '@motorent/contracts/shop-values';
import { inlineText } from './plain-text';

export interface FaqItem {
  question: string;
  answer: ArticleBlock[];
}

export interface FaqSections {
  /** What comes before the first question. */
  intro: ArticleBlock[];
  items: FaqItem[];
}

/**
 * A FAQ body split at its top-level level-2 headings: each is a question and what follows it, up
 * to the next one, is its answer. A heading with no text asks nothing and is left out.
 */
export function faqSections(body: ArticleBody, values: (ref: ShopValueRef) => string): FaqSections {
  const intro: ArticleBlock[] = [];
  const items: FaqItem[] = [];
  for (const block of body.content) {
    if (block.type === 'heading' && block.attrs.level === 2) {
      const question = inlineText(block.content ?? [], values).trim();
      if (question !== '') items.push({ question, answer: [] });
      continue;
    }
    (items.at(-1)?.answer ?? intro).push(block);
  }
  return { intro, items };
}
