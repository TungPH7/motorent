import type { ArticleBlock, ArticleBody, ArticleInline } from '@motorent/contracts/article-body';
import type { ShopValueRef } from '@motorent/contracts/shop-values';
import { describe, expect, it } from 'vitest';
import { headings } from './headings';

const heading = (content: ArticleInline[] | string, level: 2 | 3 = 2): ArticleBlock => ({
  type: 'heading',
  attrs: { level },
  content: typeof content === 'string' ? [{ type: 'text', text: content }] : content,
});
const doc = (...content: ArticleBlock[]): ArticleBody => ({ type: 'doc', content });
const values = (ref: ShopValueRef) => (ref.key === 'MODEL_DAY' ? '150.000 ₫' : '—');
const read = (...content: ArticleBlock[]) =>
  headings(doc(...content), values).map(({ id, text }) => [id, text]);

describe('headings', () => {
  it('gives the level 2 headings in order, each with an id taken from its words', () => {
    expect(
      read(
        { type: 'paragraph', content: [{ type: 'text', text: 'Words' }] },
        heading('The route, stop by stop'),
        heading('A part of it', 3),
        heading('  Best time & weather  '),
      ),
    ).toEqual([
      ['section-the-route-stop-by-stop', 'The route, stop by stop'],
      ['section-best-time-weather', 'Best time & weather'],
    ]);
  });

  it('keeps the letters of every language', () => {
    expect(
      read(
        heading('Đường đi, từng chặng'),
        heading('ルートと立ち寄り先'),
        heading('가는 길'),
        heading('路线：逐站介绍'),
        heading('Équipement'),
      ).map(([id]) => id),
    ).toEqual([
      'section-đường-đi-từng-chặng',
      'section-ルートと立ち寄り先',
      'section-가는-길',
      'section-路线-逐站介绍',
      'section-équipement',
    ]);
  });

  it('gives one heading the same id however its accents were typed', () => {
    const [composed, decomposed] = ['Đèo Hải Vân'.normalize('NFC'), 'Đèo Hải Vân'.normalize('NFD')];
    expect(read(heading(decomposed))[0]?.[0]).toBe(read(heading(composed))[0]?.[0]);
  });

  it('never gives the same id twice, whatever the headings say', () => {
    const ids = read(
      heading('Tips'),
      heading('Tips 2'),
      heading('tips!'),
      heading('Tips'),
      heading('???'),
      heading('…'),
    ).map(([id]) => id);
    expect(ids).toEqual([
      'section-tips',
      'section-tips-2',
      'section-tips-3',
      'section-tips-4',
      'section',
      'section-2',
    ]);
  });

  it('leaves an id as it was when a heading is added before it or a price in it changes', () => {
    const price: ArticleInline[] = [
      { type: 'text', text: 'A day costs ' },
      { type: 'shopValue', attrs: { key: 'MODEL_DAY', modelId: 'm1' } },
    ];
    expect(read(heading('New'), heading(price))).toEqual([
      ['section-new', 'New'],
      ['section-a-day-costs', 'A day costs 150.000 ₫'],
    ]);
  });

  it('leaves out a heading that shows nothing', () => {
    expect(read(heading('   '), { type: 'heading', attrs: { level: 2 } })).toEqual([]);
  });

  it('names the block each one is, for the body to carry the id', () => {
    const block = heading('Here');
    expect(headings(doc(block), values)[0]?.block).toBe(block);
  });
});
