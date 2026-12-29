// @vitest-environment node
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { contrast, hexTokens } from '~/testing/css-colours';

const read = (path: string) => readFileSync(join(import.meta.dirname, path), 'utf8');
const paper = read('../paper/paper-tokens.module.css');
const faq = read('faq-tokens.module.css');
const app = read('../../../../styles/tokens.css');

const DAY = /\n\.tokens \{([\s\S]*?)\n\}/;
const NIGHT = /\[data-mode='dark'\]\) \.tokens \{([\s\S]*?)\n\}/;
/** WCAG 1.4.3 for text of any size, and 1.4.11 for the lines that show where to write. */
const TEXT = 4.5;
const DRAWN = 3;

const paperDay = hexTokens(paper, DAY, 'paper');
const paperNight = { ...paperDay, ...hexTokens(paper, NIGHT, 'paper') };
const faqDay = hexTokens(faq, DAY, 'faq');
const faqNight = { ...faqDay, ...hexTokens(faq, NIGHT, 'faq') };

describe.each([
  ['day', paperDay, faqDay],
  ['night', paperNight, faqNight],
])('the colours of the FAQ by %s', (_, sheet, own) => {
  it('have a question at 4.5:1 on each of the papers', () => {
    for (const letter of ['cream', 'blue', 'sand']) {
      expect(contrast(sheet.ink, own[letter]), letter).toBeGreaterThanOrEqual(TEXT);
    }
  });

  it('have the small red names of the groups at 4.5:1', () => {
    expect(contrast(sheet.red, sheet.sheet)).toBeGreaterThanOrEqual(TEXT);
  });

  it('have the words of a note, of a warning and of a chat button at 4.5:1', () => {
    expect(contrast(sheet['none-ink'], sheet.none)).toBeGreaterThanOrEqual(TEXT);
    expect(contrast(sheet['strip-ink'], sheet.strip)).toBeGreaterThanOrEqual(TEXT);
    expect(contrast(sheet['button-ink'], sheet.button)).toBeGreaterThanOrEqual(TEXT);
  });

  it('have the ruled lines of the slip at 3:1', () => {
    expect(contrast(own.rule, sheet.sheet)).toBeGreaterThanOrEqual(DRAWN);
  });
});

describe('the button of the slip', () => {
  it('has the words on WhatsApp’s green at 4.5:1', () => {
    const colour = (name: string) =>
      new RegExp(`--color-app-${name}:\\s*(#[0-9a-f]{6})`).exec(app)?.[1];
    expect(contrast(colour('ink'), colour('whatsapp'))).toBeGreaterThanOrEqual(TEXT);
  });
});
