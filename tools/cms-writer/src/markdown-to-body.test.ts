import { readFileSync } from 'node:fs';
import {
  articleBodySchema,
  type ArticleBody,
  type ArticleList,
} from '@motorent/contracts/article-body';
import { describe, expect, it } from 'vitest';
import { bodyToMarkdown } from './body-to-markdown.js';
import { markdownToBody } from './markdown-to-body.js';

const FIXTURE_URL = new URL(
  '../../../packages/contracts/src/testing/article-body-2026-12b.json',
  import.meta.url,
);

function fixture(): ArticleBody {
  return articleBodySchema.parse(JSON.parse(readFileSync(FIXTURE_URL, 'utf8')));
}

function text(value: string, marks?: ('bold' | 'italic')[]) {
  return marks === undefined
    ? { type: 'text' as const, text: value }
    : { type: 'text' as const, text: value, marks: marks.map((type) => ({ type })) };
}

function item(value: string, ...nested: ArticleList[]) {
  return {
    type: 'listItem' as const,
    content: [{ type: 'paragraph' as const, content: [text(value)] }, ...nested],
  };
}

const SUPPORTED = [
  '## Heading two',
  '',
  '### Heading three',
  '',
  'Plain **bold** and *italic* and ***both***',
  'on a second line, a [link](https://example.com/a_\\(b\\)) and a break\\',
  'after it \\* not emphasis.',
  '',
  '- one',
  '  - two',
  '    - three',
  '- four',
  '',
  '3. first',
  '4. second',
  '',
  '> [!INFO]',
  '> Callout text',
  '>',
  '> - item in callout',
  '> <!-- image: photo-1 | Alt \\| text | Cap -->',
  '',
  '> [!WARNING]',
  '> Careful',
  '',
  '<!-- image: photo-2 -->',
  '',
  'A day costs {{MODEL_DAY:model-1}}; free within {{DELIVERY_FREE_DISTANCE}}.',
  '',
  '::video[Ride a scooter](https://youtu.be/dQw4w9WgXcQ)',
  '',
  '::map[Our shop](16.0544,108.2022,14)',
  '',
  '::chat',
  '',
].join('\n');

describe('markdownToBody', () => {
  it('turns every supported line into its block', () => {
    const expected: ArticleBody = {
      type: 'doc',
      content: [
        { type: 'heading', attrs: { level: 2 }, content: [text('Heading two')] },
        { type: 'heading', attrs: { level: 3 }, content: [text('Heading three')] },
        {
          type: 'paragraph',
          content: [
            text('Plain '),
            text('bold', ['bold']),
            text(' and '),
            text('italic', ['italic']),
            text(' and '),
            text('both', ['bold', 'italic']),
            text(' on a second line, a '),
            {
              type: 'text',
              text: 'link',
              marks: [{ type: 'link', attrs: { href: 'https://example.com/a_(b)' } }],
            },
            text(' and a break'),
            { type: 'hardBreak' },
            text('after it * not emphasis.'),
          ],
        },
        {
          type: 'bulletList',
          content: [
            item('one', {
              type: 'bulletList',
              content: [item('two', { type: 'bulletList', content: [item('three')] })],
            }),
            item('four'),
          ],
        },
        {
          type: 'orderedList',
          attrs: { start: 3 },
          content: [item('first'), item('second')],
        },
        {
          type: 'callout',
          attrs: { tone: 'info' },
          content: [
            { type: 'paragraph', content: [text('Callout text')] },
            { type: 'bulletList', content: [item('item in callout')] },
            { type: 'image', attrs: { photoId: 'photo-1', alt: 'Alt | text', caption: 'Cap' } },
          ],
        },
        {
          type: 'callout',
          attrs: { tone: 'warning' },
          content: [{ type: 'paragraph', content: [text('Careful')] }],
        },
        { type: 'image', attrs: { photoId: 'photo-2', alt: '', caption: '' } },
        {
          type: 'paragraph',
          content: [
            text('A day costs '),
            { type: 'shopValue', attrs: { key: 'MODEL_DAY', modelId: 'model-1' } },
            text('; free within '),
            { type: 'shopValue', attrs: { key: 'DELIVERY_FREE_DISTANCE', modelId: null } },
            text('.'),
          ],
        },
        {
          type: 'video',
          attrs: { provider: 'youtube', videoId: 'dQw4w9WgXcQ', title: 'Ride a scooter' },
        },
        {
          type: 'map',
          attrs: { lat: 16.0544, lng: 108.2022, zoom: 14, label: 'Our shop' },
        },
        { type: 'chatButtons' },
      ],
    };
    expect(markdownToBody(SUPPORTED)).toEqual({ ok: true, body: expected });
  });

  it('reads an empty file as an empty body', () => {
    expect(markdownToBody('')).toEqual({ ok: true, body: { type: 'doc', content: [] } });
  });

  it('accepts CRLF line endings', () => {
    const result = markdownToBody('## A\r\n\r\ntext\r\n');
    expect(result.ok).toBe(true);
  });

  it('round-trips the fixture', () => {
    const body = fixture();
    expect(markdownToBody(bodyToMarkdown(body))).toEqual({ ok: true, body });
  });

  it('round-trips text that looks like Markdown', () => {
    const body = articleBodySchema.parse({
      type: 'doc',
      content: [
        {
          type: 'paragraph',
          content: [
            { type: 'text', text: '- not a list, 1 * 2 [x] {{PRICE}} <b> ![i](u) \\ end\\' },
            { type: 'hardBreak' },
            { type: 'text', text: '# not a heading' },
            { type: 'hardBreak' },
            { type: 'text', text: '2. not a list either' },
          ],
        },
        {
          type: 'image',
          attrs: { photoId: 'p|1', alt: 'a --> b | c \\ d', caption: 'x' },
        },
        { type: 'video', attrs: { provider: 'youtube', videoId: 'dQw4w9WgXcQ', title: 'a] [b' } },
      ],
    });
    expect(markdownToBody(bodyToMarkdown(body))).toEqual({ ok: true, body });
  });
});

describe('markdownToBody refuses what it does not know', () => {
  it.each([
    ['an image', 'Intro\n\n![alt](x.png)', 3, 'unsupported-image'],
    ['an image inside text', 'Intro\nsome ![alt](x.png) text', 2, 'unsupported-image'],
    ['a table', 'Text\n\n| a | b |\n| - | - |', 3, 'unsupported-table'],
    ['an html tag in text', 'Hello\nthis is <b>bold</b>', 2, 'unsupported-html'],
    ['an html block', 'Text\n\n<div>x</div>', 3, 'unsupported-html'],
    ['an html comment', '<!-- note -->', 1, 'unsupported-html'],
    ['a level 1 heading', '# Title', 1, 'unsupported-heading'],
    ['a level 4 heading', 'Text\n\n#### Deep', 3, 'unsupported-heading'],
    ['a code block', 'Text\n\n```ts\nx\n```', 3, 'unsupported-code'],
    ['a rule', 'Text\n\n---', 3, 'unsupported-rule'],
    ['a plain quote', 'Text\n\n> quoted', 3, 'unsupported-blockquote'],
    ['an unknown callout', '> [!TIP]\n> hi', 1, 'unsupported-blockquote'],
    ['an unclosed callout', 'Text\n\n> [!INFO]\n\nAfter', 3, 'unclosed-callout'],
    ['a heading in a callout', '> [!INFO]\n> text\n> ## Head', 3, 'unsupported-in-callout'],
    ['a list of four levels', '- a\n  - b\n    - c\n      - d', 4, 'list-too-deep'],
    ['an odd indent', '- a\n - b', 2, 'bad-list-indent'],
    ['an indent that jumps', '- a\n    - b', 2, 'bad-list-indent'],
    ['a tab before a nested item', '- a\n\t- b', 2, 'bad-list-indent'],
    ['a tab before a list item', 'Text\n\n\t- a', 3, 'bad-list-indent'],
    ['a tab before text of an item', '- a\n\tmore', 2, 'bad-list-indent'],
    ['a space and a tab before an item', '- a\n \t- b', 2, 'bad-list-indent'],
    ['indented text after a blank line', '- a\n\n  more', 3, 'bad-list-indent'],
    ['an indented item after a blank line', '- a\n- b\n\n  - c', 4, 'bad-list-indent'],
    ['an unknown shop value', 'Cost\n\nis {{PRICE}}', 3, 'unknown-shop-value'],
    ['a model price without a model', '{{MODEL_DAY}}', 1, 'unknown-shop-value'],
    ['a shop value with a needless model', '{{OPENING_HOURS:m1}}', 1, 'unknown-shop-value'],
    ['an unclosed shop value', 'a {{MODEL_DAY', 1, 'unknown-shop-value'],
    ['a video that is not YouTube', '::video[T](https://vimeo.com/123)', 1, 'bad-video-link'],
    ['a map with a wrong zoom', '::map[Shop](16,108,99)', 1, 'bad-map'],
    ['a map with a wrong latitude', '::map[Shop](116,108,14)', 1, 'bad-map'],
    ['a map with a hex number', '::map[Shop](0x10,108,14)', 1, 'bad-map'],
    ['a map with an exponent', '::map[Shop](16,1e2,14)', 1, 'bad-map'],
    ['a map with an empty number', '::map[Shop](16,,14)', 1, 'bad-map'],
    ['a map without numbers', '::map[Shop](here)', 1, 'bad-map'],
    ['an unknown directive', '::gallery', 1, 'unsupported-directive'],
    ['a link to javascript', 'a\n[x](javascript:alert(1))', 2, 'bad-link'],
    ['a link without a target', 'see [x] here', 1, 'bad-link'],
    ['an emphasis left open', 'a\nb **bold', 2, 'bad-emphasis'],
    ['an image comment without a closing', 'a\n\n<!-- image: p1', 3, 'bad-image'],
    [
      'a text too long for its block',
      `::video[${'t'.repeat(300)}](dQw4w9WgXcQ)`,
      1,
      'invalid-body',
    ],
  ] as const)('%s', (_name, markdown, line, reason) => {
    expect(markdownToBody(markdown)).toEqual({ ok: false, line, reason });
  });
});

describe('markdownToBody after a list', () => {
  it('starts a paragraph for text at the margin after a blank line', () => {
    const result = markdownToBody('- a\n\nplain');
    expect(result.ok && result.body.content.map((block) => block.type)).toEqual([
      'bulletList',
      'paragraph',
    ]);
  });

  it('accepts an indented paragraph that does not follow a list', () => {
    expect(markdownToBody('Text\n\n  indented').ok).toBe(true);
  });
});
