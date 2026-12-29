import type { ArticleBlock } from '@motorent/contracts/article-body';
import { describe, expect, it } from 'vitest';
import { isTall } from './is-tall';

const words: ArticleBlock = { type: 'paragraph', content: [{ type: 'text', text: 'Yes.' }] };
const photo: ArticleBlock = { type: 'image', attrs: { photoId: 'p1', alt: '', caption: '' } };

describe('isTall', () => {
  it('is an answer with a photo or with many parts, not a few lines of words', () => {
    expect(isTall([])).toBe(false);
    expect(isTall(Array.from({ length: 6 }, () => words))).toBe(false);
    expect(isTall(Array.from({ length: 7 }, () => words))).toBe(true);
    expect(isTall([words, photo])).toBe(true);
  });
});
