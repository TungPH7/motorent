import { describe, expect, it } from 'vitest';
import {
  ARTICLE_BODY_MAX_CHARS,
  EMPTY_ARTICLE_BODY,
  articleBodySchema,
  bodyHasBlankAlt,
  bodyHasContent,
  bodyHasQuestion,
  bodyPhotoIds,
  bodyShopValueRefs,
  linkHrefSchema,
  listDepth,
} from './article-body.js';

const text = (value: string, marks?: unknown[]) => ({ type: 'text', text: value, marks });
const para = (...content: unknown[]) => ({ type: 'paragraph', content });
const item = (...content: unknown[]) => ({ type: 'listItem', content });
const list = (...items: unknown[]) => ({ type: 'bulletList', content: items });
const image = (photoId: string, alt = 'A bike') => ({
  type: 'image',
  attrs: { photoId, alt, caption: '' },
});
const doc = (...content: unknown[]) => ({ type: 'doc', content });

describe('articleBodySchema', () => {
  it('accepts what the editor writes', () => {
    const body = doc(
      { type: 'heading', attrs: { level: 2 }, content: [text('Rent')] },
      para(
        text('Visit '),
        text('us', [
          { type: 'bold' },
          { type: 'italic' },
          {
            type: 'link',
            attrs: { href: 'https://example.com', target: '_blank', rel: 'noopener', class: null },
          },
        ]),
        { type: 'hardBreak', marks: [{ type: 'bold' }] },
        { type: 'shopValue', attrs: { key: 'MODEL_DAY', modelId: 'm1' } },
      ),
      { type: 'orderedList', attrs: { start: 3 }, content: [item(para(text('one')))] },
      list(item(para(text('a')), list(item(para(text('b')))))),
      {
        type: 'callout',
        attrs: { tone: 'warning' },
        content: [para(text('Careful')), list(item(para(text('x'))))],
      },
      image('p1'),
      para(),
    );
    const parsed = articleBodySchema.parse(body);
    const link = JSON.stringify(parsed);
    expect(link).toContain('https://example.com');
    expect(link).not.toContain('target');
    expect(link).not.toContain('noopener');
    expect(JSON.stringify(parsed.content[1])).toContain('{"type":"hardBreak"}');
  });

  it('refuses unknown blocks, unsafe links, deep lists and huge bodies', () => {
    const withLink = (href: string) => doc(para(text('x', [{ type: 'link', attrs: { href } }])));
    expect(articleBodySchema.safeParse(doc({ type: 'codeBlock', content: [] })).success).toBe(
      false,
    );
    expect(articleBodySchema.safeParse(withLink('javascript:alert(1)')).success).toBe(false);
    expect(articleBodySchema.safeParse(withLink('//evil.example')).success).toBe(false);
    expect(articleBodySchema.safeParse(withLink('data:text/html,hi')).success).toBe(false);
    for (const href of [
      '/\\evil.example',
      '/\t/evil.example',
      '/\n/evil.example',
      'JAVASCRIPT:alert(1)',
      ' javascript:alert(1)',
    ]) {
      expect(articleBodySchema.safeParse(withLink(href)).success).toBe(false);
    }
    for (const href of ['http://a.test', 'mailto:a@b.test', 'tel:+84123', '/en/guides/x']) {
      expect(articleBodySchema.safeParse(withLink(href)).success).toBe(true);
    }
    expect(articleBodySchema.safeParse(withLink(`/${'a'.repeat(2000)}`)).success).toBe(false);

    const nested = (levels: number): unknown =>
      levels === 0 ? para(text('x')) : list(item(nested(levels - 1)));
    expect(articleBodySchema.safeParse(doc(nested(3))).success).toBe(true);
    expect(articleBodySchema.safeParse(doc(nested(4))).success).toBe(false);

    expect(articleBodySchema.safeParse(doc(image('p1', 'a'.repeat(201)))).success).toBe(false);
    expect(articleBodySchema.safeParse(doc(image('p1', ''))).success).toBe(true);

    const huge = doc(para(text('a'.repeat(ARTICLE_BODY_MAX_CHARS))));
    expect(JSON.stringify(huge).length).toBeGreaterThan(ARTICLE_BODY_MAX_CHARS);
    expect(articleBodySchema.safeParse(huge).success).toBe(false);
  });

  it('refuses empty text and a shop value without its model', () => {
    expect(articleBodySchema.safeParse(doc(para(text('')))).success).toBe(false);
    expect(
      articleBodySchema.safeParse(
        doc(para({ type: 'shopValue', attrs: { key: 'MODEL_DAY', modelId: null } })),
      ).success,
    ).toBe(false);
  });
});

describe('bodyHasContent', () => {
  it('tells an empty body from one with something in it', () => {
    expect(bodyHasContent(EMPTY_ARTICLE_BODY)).toBe(false);
    expect(bodyHasContent(articleBodySchema.parse(doc(para(text('   ')))))).toBe(false);
    expect(bodyHasContent(articleBodySchema.parse(doc(image('p1'))))).toBe(true);
    expect(bodyHasContent(articleBodySchema.parse(doc(para(text('hi')))))).toBe(true);
    expect(
      bodyHasContent(
        articleBodySchema.parse(
          doc(para({ type: 'shopValue', attrs: { key: 'OPENING_HOURS', modelId: null } })),
        ),
      ),
    ).toBe(true);
  });
});

describe('body walkers', () => {
  const sv = (key: string, modelId: string | null) => ({
    type: 'shopValue',
    attrs: { key, modelId },
  });
  const body = articleBodySchema.parse(
    doc(
      image('p1'),
      {
        type: 'callout',
        attrs: { tone: 'info' },
        content: [
          image('p2', ''),
          list(item(para(sv('MODEL_DAY', 'm1')), list(item(para(sv('OPENING_HOURS', null)))))),
        ],
      },
      para(sv('MODEL_DAY', 'm1')),
    ),
  );

  it('finds the numbers in a callout and in nested lists, once each', () => {
    expect(bodyShopValueRefs(body)).toEqual([
      { key: 'MODEL_DAY', modelId: 'm1' },
      { key: 'OPENING_HOURS', modelId: null },
    ]);
  });

  it('finds photos at the top and inside a callout', () => {
    expect(bodyPhotoIds(body)).toEqual(['p1', 'p2']);
  });

  it('spots an image without alt, wherever it is', () => {
    expect(bodyHasBlankAlt(body)).toBe(true);
    expect(bodyHasBlankAlt(articleBodySchema.parse(doc(image('p1', '  '))))).toBe(true);
    expect(bodyHasBlankAlt(articleBodySchema.parse(doc(image('p1'))))).toBe(false);
  });
});

describe('linkHrefSchema', () => {
  it('is the rule the editor and the api share', () => {
    const allowed = ['https://a.vn', 'http://a.vn', 'mailto:a@b.vn', 'tel:+8401', '/guides/x'];
    const refused = ['javascript:alert(1)', '//evil.test', '/\\evil.test', 'data:text/html,x', ''];
    for (const href of allowed) expect(linkHrefSchema.safeParse(href).success, href).toBe(true);
    for (const href of refused) expect(linkHrefSchema.safeParse(href).success, href).toBe(false);
  });
});

describe('listDepth', () => {
  it('counts lists inside lists, also through callouts', () => {
    const nested = (levels: number): unknown =>
      levels === 0
        ? para(text('x'))
        : list(item(para(text('x')), ...(levels > 1 ? [nested(levels - 1)] : [])));
    expect(listDepth([para(text('x')) as never])).toBe(0);
    expect(listDepth([nested(3) as never])).toBe(3);
    expect(listDepth([{ type: 'callout', content: [nested(2) as never] }])).toBe(2);
  });
});

describe('bodyHasQuestion', () => {
  const heading = (level: number) => ({
    type: 'heading',
    attrs: { level },
    content: [{ type: 'text', text: 'Why?' }],
  });
  it('is true for a level 2 heading at the top', () => {
    expect(bodyHasQuestion(articleBodySchema.parse({ type: 'doc', content: [heading(2)] }))).toBe(
      true,
    );
  });

  it('is false for a level 2 heading with no text or only spaces', () => {
    const empty = { type: 'heading', attrs: { level: 2 } };
    const blank = {
      type: 'heading',
      attrs: { level: 2 },
      content: [{ type: 'text', text: '   ' }],
    };
    expect(bodyHasQuestion(articleBodySchema.parse({ type: 'doc', content: [empty] }))).toBe(false);
    expect(bodyHasQuestion(articleBodySchema.parse({ type: 'doc', content: [blank] }))).toBe(false);
  });

  it('is true for a level 2 heading that holds only a shop value', () => {
    const value = {
      type: 'heading',
      attrs: { level: 2 },
      content: [{ type: 'shopValue', attrs: { key: 'MODEL_DAY', modelId: 'm1' } }],
    };
    expect(bodyHasQuestion(articleBodySchema.parse({ type: 'doc', content: [value] }))).toBe(true);
  });

  it('is false for a level 3 heading or a body without headings', () => {
    expect(bodyHasQuestion(articleBodySchema.parse({ type: 'doc', content: [heading(3)] }))).toBe(
      false,
    );
    expect(bodyHasQuestion(EMPTY_ARTICLE_BODY)).toBe(false);
  });
});
