import { articleBodySchema } from '@motorent/contracts/article-body';
import { describe, expect, it } from 'vitest';
import { bodyToMarkdown } from './body-to-markdown.js';

function bodyOf(content: unknown[]) {
  return articleBodySchema.parse({ type: 'doc', content });
}

describe('bodyToMarkdown', () => {
  it('writes an empty body as nothing', () => {
    expect(bodyToMarkdown(bodyOf([{ type: 'paragraph' }]))).toBe('');
  });

  it('writes blocks apart by a blank line', () => {
    const body = bodyOf([
      { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: 'Title' }] },
      {
        type: 'paragraph',
        content: [
          { type: 'text', text: 'a ' },
          { type: 'text', text: 'b', marks: [{ type: 'bold' }, { type: 'italic' }] },
          { type: 'hardBreak' },
          { type: 'text', text: '- c' },
        ],
      },
      { type: 'chatButtons' },
    ]);
    expect(bodyToMarkdown(body)).toBe('## Title\n\na ***b***\\\n\\- c\n\n::chat\n');
  });

  it('writes an image as a comment, with its alt and caption only when it has them', () => {
    const body = bodyOf([
      { type: 'image', attrs: { photoId: 'p1', alt: '', caption: '' } },
      { type: 'image', attrs: { photoId: 'p2', alt: 'A | B', caption: 'x --> y' } },
    ]);
    expect(bodyToMarkdown(body)).toBe(
      '<!-- image: p1 -->\n\n<!-- image: p2 | A \\| B | x --\\> y -->\n',
    );
  });

  it('writes a callout as a quote and a list with two spaces per level', () => {
    const item = (text: string, ...nested: unknown[]) => ({
      type: 'listItem',
      content: [{ type: 'paragraph', content: [{ type: 'text', text }] }, ...nested],
    });
    const body = bodyOf([
      {
        type: 'callout',
        attrs: { tone: 'warning' },
        content: [
          { type: 'paragraph', content: [{ type: 'text', text: 'Careful' }] },
          {
            type: 'orderedList',
            attrs: { start: 2 },
            content: [item('a', { type: 'bulletList', content: [item('b')] })],
          },
        ],
      },
    ]);
    expect(bodyToMarkdown(body)).toBe('> [!WARNING]\n> Careful\n>\n> 2. a\n>   - b\n');
  });
});
