import type { ArticleInline } from '@motorent/contracts/article-body';
import { describe, expect, it } from 'vitest';
import { isWayOn } from './is-way-on';

const words = (text: string): ArticleInline => ({ type: 'text', text });
const link = (text: string, href = '/prices'): ArticleInline => ({
  type: 'text',
  text,
  marks: [{ type: 'link', attrs: { href } }],
});
const paragraph = (...content: ArticleInline[]) => ({ type: 'paragraph' as const, content });

describe('isWayOn', () => {
  it('is a paragraph of one link, spaces round it and bold parts of it included', () => {
    expect(isWayOn(paragraph(link('Prices')))).toBe(true);
    expect(isWayOn(paragraph(words(' '), link('The '), link('prices'), words(' ')))).toBe(true);
  });

  it('is no paragraph with words, two links or a number of the shop beside it, nor an empty one', () => {
    expect(isWayOn(paragraph(words('See '), link('prices')))).toBe(false);
    expect(isWayOn(paragraph(link('a'), link('b', '/guides')))).toBe(false);
    expect(
      isWayOn(
        paragraph(link('a'), { type: 'shopValue', attrs: { key: 'MODEL_DAY', modelId: 'm' } }),
      ),
    ).toBe(false);
    expect(isWayOn(paragraph())).toBe(false);
    expect(isWayOn({ type: 'paragraph' })).toBe(false);
  });
});
