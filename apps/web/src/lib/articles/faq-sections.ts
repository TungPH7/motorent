import type { ArticleBlock, ArticleBody } from '@motorent/contracts/article-body';
import type { ShopValueRef } from '@motorent/contracts/shop-values';
import { headingIds, type HeadingBlock } from './heading-ids';
import { inlineText } from './plain-text';

export interface FaqItem {
  /** What the address names (`#question-do-i-need-a-licence`). */
  id: string;
  question: string;
  answer: ArticleBlock[];
}

/** Questions that belong together. */
export interface FaqGroup {
  /** Null, as the title, for questions that stand in no group. */
  id: string | null;
  title: string | null;
  /** What stands between the title and the first question. */
  intro: ArticleBlock[];
  items: FaqItem[];
}

export interface FaqSections {
  /** What comes before the first group or question. */
  intro: ArticleBlock[];
  groups: FaqGroup[];
}

/** No other id of the page starts so. */
const GROUP_PREFIX = 'topic';
const QUESTION_PREFIX = 'question';

/**
 * A FAQ body as groups of questions. A top-level level 2 heading with a level 3 one under it is a
 * group, and each level 3 heading a question; without one it is a question itself, in a group with no
 * title (a FAQ from before there were groups has only those). What follows a question, up to the next
 * heading, is its answer. A heading with no text asks nothing and is left out.
 */
export function faqSections(body: ArticleBody, values: (ref: ShopValueRef) => string): FaqSections {
  const textOf = (block: HeadingBlock) => inlineText(block.content ?? [], values).trim();
  const shown = body.content.filter(
    (block): block is HeadingBlock => block.type === 'heading' && textOf(block) !== '',
  );
  const idOf = headingIds();
  const intro: ArticleBlock[] = [];
  const groups: FaqGroup[] = [];
  /** Where the blocks between two headings go. */
  let into = intro;
  for (const block of body.content) {
    if (block.type !== 'heading') {
      into.push(block);
      continue;
    }
    const place = shown.indexOf(block);
    if (place === -1) continue;
    const { level } = block.attrs;
    if (level === 2 && shown[place + 1]?.attrs.level === 3) {
      const id = idOf(GROUP_PREFIX, block);
      const group: FaqGroup = { id, title: textOf(block), intro: [], items: [] };
      groups.push(group);
      into = group.intro;
      continue;
    }
    let group = groups.at(-1);
    if (level === 3 && !group) {
      // Before the first level 2 heading it is a small heading of the introduction.
      into.push(block);
      continue;
    }
    if (!group || (level === 2 && group.title !== null)) {
      group = { id: null, title: null, intro: [], items: [] };
      groups.push(group);
    }
    const item: FaqItem = {
      id: idOf(QUESTION_PREFIX, block),
      question: textOf(block),
      answer: [],
    };
    group.items.push(item);
    into = item.answer;
  }
  return { intro, groups };
}

/** Every question, in the order of the page: for the home page and the structured data. */
export const faqItems = ({ groups }: FaqSections): FaqItem[] =>
  groups.flatMap(({ items }) => items);
