import { describe, expect, it } from 'vitest';
import { EMPTY_ARTICLE_BODY, articleBodySchema, type ArticleBody } from './article-body.js';
import { readingMinutes } from './reading-time.js';

const paragraph = (...texts: string[]) => ({
  type: 'paragraph',
  content: texts.map((text) => ({ type: 'text', text })),
});

const bodyOf = (...content: unknown[]): ArticleBody =>
  articleBodySchema.parse({ type: 'doc', content });

const words = (count: number): string => Array.from({ length: count }, () => 'ride').join(' ');

describe('readingMinutes', () => {
  it('is at least one minute, even for an empty body', () => {
    expect(readingMinutes(EMPTY_ARTICLE_BODY)).toBe(1);
    expect(readingMinutes(bodyOf(paragraph('Hello')))).toBe(1);
  });

  it('reads 200 words a minute and rounds up', () => {
    expect(readingMinutes(bodyOf(paragraph(words(200))))).toBe(1);
    expect(readingMinutes(bodyOf(paragraph(words(201))))).toBe(2);
    expect(readingMinutes(bodyOf(paragraph(words(600))))).toBe(3);
  });

  it('reads 500 Han or kana characters a minute, whatever the spaces', () => {
    expect(readingMinutes(bodyOf(paragraph('车'.repeat(500))))).toBe(1);
    expect(readingMinutes(bodyOf(paragraph('车'.repeat(501))))).toBe(2);
    expect(readingMinutes(bodyOf(paragraph(`${'ば'.repeat(600)}${'バー'.repeat(250)}`)))).toBe(3);
  });

  it('does not count punctuation', () => {
    expect(readingMinutes(bodyOf(paragraph('车，。'.repeat(500))))).toBe(1);
    expect(readingMinutes(bodyOf(paragraph(`${words(200)} — ! ...`)))).toBe(1);
  });

  it('adds the two parts before rounding', () => {
    expect(readingMinutes(bodyOf(paragraph(words(100), ' ', '车'.repeat(250))))).toBe(1);
    expect(readingMinutes(bodyOf(paragraph(words(100), ' ', '车'.repeat(251))))).toBe(2);
  });

  it('counts Korean by words', () => {
    expect(readingMinutes(bodyOf(paragraph(Array(200).fill('오토바이').join(' '))))).toBe(1);
    expect(readingMinutes(bodyOf(paragraph(Array(201).fill('오토바이').join(' '))))).toBe(2);
  });

  it('counts headings, lists, callouts and image captions', () => {
    const body = bodyOf(
      { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: words(50) }] },
      {
        type: 'bulletList',
        content: [{ type: 'listItem', content: [paragraph(words(50))] }],
      },
      { type: 'callout', attrs: { tone: 'info' }, content: [paragraph(words(50))] },
      { type: 'image', attrs: { photoId: 'p1', alt: 'A bike', caption: words(51) } },
    );
    expect(readingMinutes(body)).toBe(2);
  });

  it('does not split a word whose letters carry different marks', () => {
    const split = { type: 'paragraph', content: [] as unknown[] };
    for (let index = 0; index < 200; index += 1) {
      split.content.push(
        { type: 'text', text: 'ri', marks: [{ type: 'bold' }] },
        { type: 'text', text: 'de ' },
      );
    }
    expect(readingMinutes(bodyOf(split))).toBe(1);
  });
});
