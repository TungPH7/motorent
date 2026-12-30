import type { ArticleBlock, ArticleBody, ArticleInline } from '@motorent/contracts/article-body';
import { describe, expect, it } from 'vitest';
import { faqItems, faqSections } from './faq-sections';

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
const h2 = (value: string) => heading(2, text(value));
const h3 = (value: string) => heading(3, text(value));
const body = (...content: ArticleBlock[]): ArticleBody => ({ type: 'doc', content });
const values = () => '150.000 ₫';
const read = (...content: ArticleBlock[]) => faqSections(body(...content), values);
/** The groups as their title and their questions, without the rest. */
const outline = (...content: ArticleBlock[]) =>
  read(...content).groups.map(({ title, items }) => [title, items.map((item) => item.question)]);

describe('faqSections', () => {
  it('makes a level 2 heading with level 3 headings under it a group of questions', () => {
    const { intro, groups } = read(
      para('Welcome'),
      h2('Before you rent'),
      para('Read this first.'),
      h3('What do I need?'),
      para('A licence.'),
      para('And a phone.'),
      h3('Do you keep my passport?'),
      h2('On the road'),
      h3('Can I keep the bike longer?'),
      para('Ask us.'),
    );
    expect(intro).toEqual([para('Welcome')]);
    expect(groups).toEqual([
      {
        id: 'topic-before-you-rent',
        title: 'Before you rent',
        intro: [para('Read this first.')],
        items: [
          {
            id: 'question-what-do-i-need',
            question: 'What do I need?',
            answer: [para('A licence.'), para('And a phone.')],
          },
          {
            id: 'question-do-you-keep-my-passport',
            question: 'Do you keep my passport?',
            answer: [],
          },
        ],
      },
      {
        id: 'topic-on-the-road',
        title: 'On the road',
        intro: [],
        items: [
          {
            id: 'question-can-i-keep-the-bike-longer',
            question: 'Can I keep the bike longer?',
            answer: [para('Ask us.')],
          },
        ],
      },
    ]);
  });

  it('takes the level 2 headings of an old FAQ as its questions, in one group without a title', () => {
    const { intro, groups } = read(para('Intro'), h2('Q1'), para('A1'), h2('Q2'), h2('Q3'));
    expect(intro).toHaveLength(1);
    expect(groups).toEqual([
      {
        id: null,
        title: null,
        intro: [],
        items: [
          { id: 'question-q1', question: 'Q1', answer: [para('A1')] },
          { id: 'question-q2', question: 'Q2', answer: [] },
          { id: 'question-q3', question: 'Q3', answer: [] },
        ],
      },
    ]);
  });

  it('keeps the order of groups and lone questions', () => {
    expect(
      outline(h2('Lone 1'), h2('Lone 2'), h2('Group'), h3('In 1'), h3('In 2'), h2('Lone 3')),
    ).toEqual([
      [null, ['Lone 1', 'Lone 2']],
      ['Group', ['In 1', 'In 2']],
      [null, ['Lone 3']],
    ]);
  });

  it('writes a question as plain text: no marks, a shop value as its text', () => {
    const { groups } = read(
      heading(
        2,
        text('How much is it from ', [{ type: 'bold' }]),
        { type: 'shopValue', attrs: { key: 'MODEL_DAY', modelId: 'm1' } },
        text('?'),
      ),
    );
    expect(groups[0]?.items[0]).toMatchObject({
      id: 'question-how-much-is-it-from',
      question: 'How much is it from 150.000 ₫?',
    });
  });

  it('has no group without a question, and leaves a small heading before them to the intro', () => {
    expect(read(h2('Q')).intro).toEqual([]);
    expect(read(para('Only text'))).toEqual({ intro: [para('Only text')], groups: [] });
    expect(read(h3('Good to know'), para('x'), h2('Q'))).toMatchObject({
      intro: [h3('Good to know'), para('x')],
      groups: [{ title: null, items: [{ question: 'Q' }] }],
    });
  });

  it('ignores a heading with no text, which asks nothing and makes no group', () => {
    expect(read(h2('Q1'), h2('  '), para('A1'), h3(' '), para('A2')).groups).toEqual([
      {
        id: null,
        title: null,
        intro: [],
        items: [{ id: 'question-q1', question: 'Q1', answer: [para('A1'), para('A2')] }],
      },
    ]);
  });

  it('gives every group and question an id of its own, in the letters of any language', () => {
    const { groups } = read(
      h2('Deposit'),
      h3('Deposit'),
      h3('Deposit?'),
      h2('반납'),
      h3('늦으면 어떻게 되나요?'),
      h2('main'),
    );
    expect(groups.flatMap(({ id, items }) => [id, ...items.map((item) => item.id)])).toEqual([
      'topic-deposit',
      'question-deposit',
      'question-deposit-2',
      'topic-반납',
      'question-늦으면-어떻게-되나요',
      null,
      'question-main',
    ]);
  });
});

describe('faqItems', () => {
  it('lists the questions of every group in the order of the page, and no group title', () => {
    const sections = read(h2('Lone'), h2('Group'), para('Its intro'), h3('In'), para('Yes.'));
    expect(faqItems(sections).map(({ question }) => question)).toEqual(['Lone', 'In']);
    expect(faqItems(sections)[1]?.answer).toEqual([para('Yes.')]);
  });
});
