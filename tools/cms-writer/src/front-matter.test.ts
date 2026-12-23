import { describe, expect, it } from 'vitest';
import { formatDraftFile, parseDraftFile } from './front-matter.js';

const FILE = [
  '---',
  'title: Rent a bike',
  'slug: rent-a-bike',
  'description: How it works',
  '---',
  'Hello',
  'World',
].join('\n');

describe('parseDraftFile', () => {
  it('reads the fields and the Markdown after them', () => {
    expect(parseDraftFile(FILE)).toEqual({
      ok: true,
      draft: {
        title: 'Rent a bike',
        slug: 'rent-a-bike',
        description: 'How it works',
        markdown: 'Hello\nWorld',
        markdownStartLine: 6,
      },
    });
  });

  it('keeps colons inside a value and accepts an empty slug', () => {
    const result = parseDraftFile('---\ntitle: Tip: sleep\nslug:\ndescription:\n---\nBody');
    expect(result).toMatchObject({
      ok: true,
      draft: { title: 'Tip: sleep', slug: '', description: '' },
    });
  });

  it('reads a quoted value as JSON text', () => {
    const result = parseDraftFile('---\ntitle: "  spaced \\"x\\""\nslug:\ndescription:\n---\n');
    expect(result).toMatchObject({ ok: true, draft: { title: '  spaced "x"' } });
  });

  it('reads CRLF files', () => {
    expect(parseDraftFile(FILE.replace(/\n/g, '\r\n'))).toMatchObject({
      ok: true,
      draft: { markdown: 'Hello\nWorld' },
    });
  });

  it.each([
    ['no opening line', 'title: x\n', 1, 'missing-open'],
    ['no closing line', '---\ntitle: x\nslug:\ndescription:\nBody', 1, 'missing-close'],
    ['a line that is not a field', '---\ntitle: x\noops\n---\n', 3, 'bad-line'],
    ['an unknown field', '---\ntitle: x\ncolor: red\n---\n', 3, 'unknown-key'],
    ['a field twice', '---\ntitle: x\ntitle: y\n---\n', 3, 'duplicate-key'],
    ['a missing field', '---\ntitle: x\nslug:\n---\nBody', 4, 'missing-key'],
    ['a broken quoted value', '---\ntitle: "x\nslug:\ndescription:\n---\n', 2, 'bad-value'],
  ] as const)('refuses %s', (_name, text, line, reason) => {
    expect(parseDraftFile(text)).toEqual({ ok: false, line, reason });
  });
});

describe('viRevision', () => {
  const head = '---\ntitle: a\nslug:\ndescription:\n';
  it('is optional, and read as a number with its line', () => {
    expect(parseDraftFile(head + 'viRevision: 12\n---\nB')).toMatchObject({
      ok: true,
      draft: { viRevision: 12, viRevisionLine: 5, markdownStartLine: 7 },
    });
    expect(parseDraftFile(head + '---\nB')).toMatchObject({ ok: true, draft: {} });
  });

  it.each(['-1', '1.5', 'x', '', '"3"', '1e2'])('refuses the value %j', (value) => {
    expect(parseDraftFile(head + `viRevision: ${value}\n---\n`)).toEqual({
      ok: false,
      line: 5,
      reason: 'bad-value',
    });
  });

  it('is written by formatDraftFile and read back', () => {
    const text = formatDraftFile({
      title: 'a',
      slug: '',
      description: '',
      markdown: '',
      viRevision: 3,
    });
    expect(text).toBe(head + 'viRevision: 3\n---\n');
    expect(parseDraftFile(text)).toMatchObject({ ok: true, draft: { viRevision: 3 } });
  });
});

describe('formatDraftFile', () => {
  it('writes a file that parses back to the same draft', () => {
    const draft = { title: ' odd "title"', slug: '', description: 'a: b', markdown: 'Body\n' };
    const parsed = parseDraftFile(formatDraftFile(draft));
    expect(parsed).toMatchObject({ ok: true, draft });
  });
});
