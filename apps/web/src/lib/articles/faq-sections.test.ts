import type { ArticleBlock, ArticleBody, ArticleInline } from '@motorent/contracts/article-body';
import { describe, expect, it } from 'vitest';
import { faqSections } from './faq-sections';

const text = (value: string, marks?: { type: 'bold' }[]) => ({
  type: 'text' as const,
  text: value,
  ...(marks && { marks }),
});
const para = (value: string): ArticleBlock => ({ type: 'paragraph', content: [text(value)] });
const heading = (level: 2 | 3, ...content: ArticleInline[]): ArticleBlock => ({
  type: 'heading',
  attrs: { level },
  content,
});
const body = (...content: ArticleBlock[]): ArticleBody => ({ type: 'doc', content });
const values = () => '150.000 ₫';

describe('faqSections', () => {
  it('splits questions and keeps the rest', () => {
    const result = faqSections(
      body(
        para('Intro'),
        heading(2, text('Q1')),
        para('A1'),
        heading(3, text('Detail')),
        para('More'),
        heading(2, text('Q2')),
        heading(2, text('Q3')),
        {
          type: 'bulletList',
          content: [{ type: 'listItem', content: [{ type: 'paragraph', content: [text('x')] }] }],
        },
      ),
      values,
    );
    expect(result.intro).toHaveLength(1);
    expect(result.items.map((entry) => entry.question)).toEqual(['Q1', 'Q2', 'Q3']);
    expect(result.items[0]?.answer.map((block) => block.type)).toEqual([
      'paragraph',
      'heading',
      'paragraph',
    ]);
    expect(result.items[1]?.answer).toEqual([]);
    expect(result.items[2]?.answer).toHaveLength(1);
  });

  it('writes the question as plain text: no marks, a shop value as its text', () => {
    const result = faqSections(
      body(
        heading(
          2,
          text('How much is it from ', [{ type: 'bold' }]),
          { type: 'shopValue', attrs: { key: 'MODEL_DAY', modelId: 'm1' } },
          text('?'),
        ),
      ),
      values,
    );
    expect(result.items[0]?.question).toBe('How much is it from 150.000 ₫?');
  });

  it('has no intro when the body starts with a question, and no items without one', () => {
    expect(faqSections(body(heading(2, text('Q'))), values).intro).toEqual([]);
    const flat = faqSections(body(para('Only text')), values);
    expect(flat.items).toEqual([]);
    expect(flat.intro).toHaveLength(1);
  });

  it('ignores a question heading with no text', () => {
    const result = faqSections(
      body(heading(2, text('Q1')), heading(2, text('  ')), para('A1')),
      values,
    );
    expect(result.items).toHaveLength(1);
    expect(result.items[0]?.answer).toHaveLength(1);
  });
});
