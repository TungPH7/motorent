import type { ArticleBlock } from '@motorent/contracts/article-body';

type Paragraph = Extract<ArticleBlock, { type: 'paragraph' }>;

/** Whether a paragraph is one link and nothing else: the way on from an answer. */
export function isWayOn({ content = [] }: Paragraph): boolean {
  const words = content.filter((node) => node.type !== 'text' || node.text.trim() !== '');
  const links = words.map((node) =>
    node.type === 'text' ? node.marks?.find((mark) => mark.type === 'link')?.attrs.href : undefined,
  );
  return links[0] !== undefined && links.every((href) => href === links[0]);
}
