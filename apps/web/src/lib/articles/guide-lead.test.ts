import type { ArticleBlock } from '@motorent/contracts/article-body';
import type { PublicArticle } from '@motorent/contracts/public-articles';
import { describe, expect, it } from 'vitest';
import { articleFixture } from '~/testing/msw/public-api';
import { guideLead } from './guide-lead';

const url = (name: string) => `https://photos.test/public/articles/a1/${name}.jpg`;
const photo = (name: string) => ({ url: url(name), width: 1600, height: 900 });
const image = (photoId: string, caption = ''): ArticleBlock => ({
  type: 'image',
  attrs: { photoId, alt: `Alt of ${photoId}`, caption },
});
const line: ArticleBlock = { type: 'paragraph', content: [{ type: 'text', text: 'Words' }] };
const guide = (content: ArticleBlock[], overrides: Partial<PublicArticle> = {}) =>
  articleFixture({
    body: { type: 'doc', content },
    photos: { one: photo('one'), two: photo('two') },
    cover: photo('one'),
    ...overrides,
  });

describe('guideLead', () => {
  it('takes the cover out of a body that opens with it, with its words', () => {
    expect(guideLead(guide([image('one', 'The pass'), line, image('two')]))).toEqual({
      cover: {
        src: '/photos/articles/a1/one.jpg',
        width: 1600,
        height: 900,
        alt: 'Alt of one',
        caption: 'The pass',
      },
      body: { type: 'doc', content: [line, image('two')] },
    });
  });

  it('looks past what the page does not draw', () => {
    const nothing: ArticleBlock[] = [
      { type: 'paragraph' },
      { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: ' ' }] },
      image('gone'),
    ];
    const lead = guideLead(guide([...nothing, image('one'), line]));
    expect(lead.body.content).toEqual([...nothing, line]);
    expect(lead.cover?.alt).toBe('Alt of one');
  });

  it('takes the cover out from wherever it stands in the body', () => {
    const lead = guideLead(guide([line, image('two'), image('one', 'The pass'), line]));
    expect(lead.body.content).toEqual([line, image('two'), line]);
    expect(lead.cover).toMatchObject({ alt: 'Alt of one', caption: 'The pass' });
  });

  describe('with a cover that stands inside a note', () => {
    const words = {
      type: 'paragraph' as const,
      content: [{ type: 'text' as const, text: 'Note' }],
    };
    const picture = {
      type: 'image' as const,
      attrs: { photoId: 'one', alt: 'Alt of one', caption: 'The pass' },
    };
    const note = (
      content: Extract<ArticleBlock, { type: 'callout' }>['content'],
    ): ArticleBlock => ({
      type: 'callout',
      attrs: { tone: 'info' },
      content,
    });

    it('takes it out of the note, with its words', () => {
      const lead = guideLead(guide([line, note([picture, words]), image('two')]));
      expect(lead.body.content).toEqual([line, note([words]), image('two')]);
      expect(lead.cover).toMatchObject({ alt: 'Alt of one', caption: 'The pass' });
    });

    it('leaves no empty note behind', () => {
      expect(guideLead(guide([line, note([picture])])).body.content).toEqual([line]);
    });

    it('takes it once where the body shows it in two places', () => {
      const lead = guideLead(guide([note([picture, words]), image('one')]));
      expect(lead.body.content).toEqual([note([words]), image('one')]);
    });
  });

  it('is for the eye only where the body does not show the cover', () => {
    const lead = guideLead(guide([line, image('two')]));
    expect(lead.body.content).toEqual([line, image('two')]);
    expect(lead.cover).toMatchObject({ alt: '', caption: '' });
  });

  it('has no cover when the guide has none, or one the site may not serve', () => {
    const plain = guide([line], { cover: null });
    expect(guideLead(plain)).toEqual({ cover: null, body: plain.body });
    const foreign = { url: 'https://elsewhere.test/1.jpg', width: 1, height: 1 };
    const lead = guideLead(
      guide([image('one'), line], { cover: foreign, photos: { one: foreign } }),
    );
    expect(lead.cover).toBeNull();
  });
});
