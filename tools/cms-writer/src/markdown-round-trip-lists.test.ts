import { articleBodySchema, type ArticleBody } from '@motorent/contracts/article-body';
import { describe, expect, it } from 'vitest';
import { bodyToMarkdown } from './body-to-markdown.js';
import { markdownToBody } from './markdown-to-body.js';

const text = (value: string) => ({ type: 'text', text: value });
const hardBreak = { type: 'hardBreak' };
const paragraph = (...content: unknown[]) =>
  content.length > 0 ? { type: 'paragraph', content } : { type: 'paragraph' };
const item = (...content: unknown[]) => ({ type: 'listItem', content });
const bullets = (...items: unknown[]) => ({ type: 'bulletList', content: items });
const bodyOf = (...content: unknown[]): ArticleBody =>
  articleBodySchema.parse({ type: 'doc', content });

function roundTrip(body: ArticleBody) {
  const markdown = bodyToMarkdown(body);
  return { markdown, result: markdownToBody(markdown) };
}

describe('lists keep their breaks and the place of their paragraphs', () => {
  it('keeps both breaks when an item continues after a paragraph that ends in a break', () => {
    const body = bodyOf(bullets(item(paragraph(text('a'), hardBreak), paragraph(text('b')))));
    const { markdown, result } = roundTrip(body);
    expect(markdown).toBe('- a\\\n  \\\n  b\n');
    expect(result).toEqual({
      ok: true,
      body: bodyOf(bullets(item(paragraph(text('a'), hardBreak, hardBreak, text('b'))))),
    });
  });

  it('keeps a trailing break of a nested item when the outer item goes on', () => {
    const body = bodyOf(
      bullets(
        item(
          paragraph(text('a')),
          bullets(item(paragraph(text('n'), hardBreak))),
          paragraph(text('b')),
        ),
      ),
    );
    const { markdown, result } = roundTrip(body);
    expect(markdown).toBe('- a\n  - n\\\n  b\n');
    expect(result).toEqual({ ok: true, body });
  });

  it('keeps a paragraph after a nested list in the outer item', () => {
    const body = bodyOf(
      bullets(
        item(
          paragraph(text('a')),
          bullets(item(paragraph(text('n')))),
          paragraph(text('b'), hardBreak, text('c')),
          bullets(item(paragraph(text('m')))),
        ),
        item(paragraph(text('z'))),
      ),
    );
    const { markdown, result } = roundTrip(body);
    expect(markdown).toBe('- a\n  - n\n  b\\\n  c\n  - m\n- z\n');
    expect(result).toEqual({ ok: true, body });
  });

  it('keeps a paragraph after a deeper nested list in the right item', () => {
    const body = bodyOf(
      bullets(
        item(
          paragraph(text('a')),
          bullets(
            item(paragraph(text('n')), bullets(item(paragraph(text('d')))), paragraph(text('x'))),
          ),
          paragraph(text('y')),
        ),
      ),
    );
    const { markdown, result } = roundTrip(body);
    expect(markdown).toBe('- a\n  - n\n    - d\n    x\n  y\n');
    expect(result).toEqual({ ok: true, body });
  });

  it('keeps a soft-wrapped line with its own item', () => {
    expect(markdownToBody('- a\n  - n\n    wrapped\n  y')).toEqual({
      ok: true,
      body: bodyOf(
        bullets(
          item(
            paragraph(text('a')),
            bullets(item(paragraph(text('n wrapped')))),
            paragraph(text('y')),
          ),
        ),
      ),
    });
  });
});

describe('small things that used to break a save', () => {
  it('writes a bang before a link so it is not read as an image', () => {
    const link = { type: 'link', attrs: { href: 'https://a.com' } };
    const body = bodyOf(
      paragraph(text('Book now!'), { type: 'text', text: 'WhatsApp', marks: [link] }),
    );
    const { markdown, result } = roundTrip(body);
    expect(markdown).toBe('Book now\\![WhatsApp](https://a.com)\n');
    expect(result).toEqual({ ok: true, body });
  });

  it('reads an escaped bang as a bang', () => {
    expect(markdownToBody('Hi\\![x](https://a.com)')).toMatchObject({ ok: true });
  });

  it.each([[[]], [[text('  ')]]])('writes an empty callout as one it can read back', (content) => {
    const body = bodyOf({
      type: 'callout',
      attrs: { tone: 'info' },
      content: [paragraph(...content)],
    });
    const { markdown, result } = roundTrip(body);
    expect(markdown).toBe('> [!INFO]\n>\n');
    expect(result).toEqual({
      ok: true,
      body: bodyOf({ type: 'callout', attrs: { tone: 'info' }, content: [paragraph()] }),
    });
  });

  it('still refuses a callout header with nothing under it', () => {
    expect(markdownToBody('> [!INFO]\n\ntext')).toEqual({
      ok: false,
      line: 1,
      reason: 'unclosed-callout',
    });
  });

  it.each([1e-7, -1.5e-7, 16.0544, 0, 123456.789e-9])(
    'writes a coordinate %s in plain digits',
    (lat) => {
      const body = bodyOf({
        type: 'map',
        attrs: { lat, lng: 108.2, zoom: 14, label: 'Shop' },
      });
      const { markdown, result } = roundTrip(body);
      expect(markdown).not.toMatch(/e[+-]?\d/);
      expect(result).toEqual({ ok: true, body });
    },
  );

  it('drops the spaces before a hard break backslash', () => {
    expect(markdownToBody('a  \\\nb')).toEqual({
      ok: true,
      body: bodyOf(paragraph(text('a'), hardBreak, text('b'))),
    });
  });
});
