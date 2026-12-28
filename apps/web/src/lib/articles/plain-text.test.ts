import type { ArticleBlock, ArticleParagraph } from '@motorent/contracts/article-body';
import { describe, expect, it } from 'vitest';
import { plainText } from './plain-text';

const text = (value: string) => ({ type: 'text' as const, text: value });
const para = (...content: ReturnType<typeof text>[]): ArticleParagraph => ({
  type: 'paragraph',
  content,
});
const item = (value: string) => ({ type: 'listItem' as const, content: [para(text(value))] });

describe('plainText', () => {
  const values = () => '150.000 ₫';

  it('gives each top-level block one line and drops images', () => {
    const blocks: ArticleBlock[] = [
      para(text('First '), text('line')),
      { type: 'image', attrs: { photoId: 'p1', alt: 'A bike', caption: 'Caption' } },
      { type: 'bulletList', content: [item('one'), item('two')] },
      {
        type: 'callout',
        attrs: { tone: 'info' },
        content: [para(text('Note')), para(text('More'))],
      },
    ];
    expect(plainText(blocks, values)).toBe('First line\none two\nNote More');
  });

  it('writes a shop value as the text the caller gives for it, and a hard break as a space', () => {
    const blocks: ArticleBlock[] = [
      {
        type: 'paragraph',
        content: [
          text('From '),
          { type: 'shopValue', attrs: { key: 'MODEL_DAY', modelId: 'm1' } },
          { type: 'hardBreak' },
          text('a day'),
        ],
      },
    ];
    expect(plainText(blocks, values)).toBe('From 150.000 ₫ a day');
  });

  it('is empty for no text, with no blank lines between the blocks that have some', () => {
    expect(plainText([], values)).toBe('');
    expect(plainText([para(), para(text('x'))], values)).toBe('x');
  });
});
