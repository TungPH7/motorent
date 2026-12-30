// @vitest-environment node
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { blocks, readCss, rulesOf } from '~/testing/css-blocks';

const css = readCss(join(import.meta.dirname, 'faq-letter.module.css'));

describe('an open letter of a long FAQ in a browser without ::details-content', () => {
  it('keeps the envelope as wide as beside its answer, and the answer clear of it', () => {
    const [fallback = ''] = blocks(css, '@supports not selector(::details-content)');
    const rules = fallback.slice(fallback.indexOf('{') + 1);
    expect(rulesOf(rules, '.letter[open]')).toContain('display: block');
    expect(rulesOf(rules, '.letter[open]')).toContain(
      '--faq-answer-space: var(--faq-answer-space-under)',
    );
    expect(rulesOf(rules, '.letter[open] .envelope')).toContain(
      'max-inline-size: var(--faq-column)',
    );
  });
});
