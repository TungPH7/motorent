import type { ArticleBlock } from '@motorent/contracts/article-body';

/** What stands higher than a letter on its own. */
const TALL_BLOCKS: ReadonlySet<ArticleBlock['type']> = new Set(['image', 'video', 'map']);
/** More blocks than this run well past the letter beside them. */
const MOST_BLOCKS = 6;

/** Whether an answer is so tall that a letter centred beside it would be far from its start. */
export const isTall = (answer: readonly ArticleBlock[]): boolean =>
  answer.length > MOST_BLOCKS || answer.some(({ type }) => TALL_BLOCKS.has(type));
