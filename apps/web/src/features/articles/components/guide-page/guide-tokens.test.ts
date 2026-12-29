// @vitest-environment node
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { contrast, hexTokens } from '~/testing/css-colours';

const read = (path: string) => readFileSync(join(import.meta.dirname, path), 'utf8');
const paper = read('../paper/paper-tokens.module.css');
const guide = read('guide-tokens.module.css');

const DAY = /\n\.tokens \{([\s\S]*?)\n\}/;
const NIGHT = /\[data-mode='dark'\]\) \.tokens \{([\s\S]*?)\n\}/;
/** WCAG 1.4.3 for text of any size, and 1.4.11 for what is drawn. */
const TEXT = 4.5;
const DRAWN = 3;

const paperDay = hexTokens(paper, DAY, 'paper');
const paperNight = { ...paperDay, ...hexTokens(paper, NIGHT, 'paper') };
const guideDay = hexTokens(guide, DAY, 'guide');
const guideNight = { ...guideDay, ...hexTokens(guide, NIGHT, 'guide') };

describe.each([
  ['day', paperDay, guideDay],
  ['night', paperNight, guideNight],
])('the colours of a guide by %s', (_, sheet, own) => {
  it('have a milestone’s number on its stone at 4.5:1', () => {
    expect(contrast(own['stone-ink'], own.stone)).toBeGreaterThanOrEqual(TEXT);
  });

  it('have the words of a warning and of a note at 4.5:1', () => {
    expect(contrast(sheet['strip-ink'], sheet.strip)).toBeGreaterThanOrEqual(TEXT);
    expect(contrast(sheet['none-ink'], sheet.none)).toBeGreaterThanOrEqual(TEXT);
  });

  it('have the phone’s contents list, ink and links on its sand, at 4.5:1', () => {
    expect(contrast(sheet.ink, sheet.none)).toBeGreaterThanOrEqual(TEXT);
    expect(contrast(sheet.body, sheet.none)).toBeGreaterThanOrEqual(TEXT);
  });

  it('have the tape of a warning and the line of a road stand out', () => {
    expect(contrast(own.tape, sheet.strip)).toBeGreaterThanOrEqual(DRAWN);
    expect(contrast(own.dash, own.road)).toBeGreaterThanOrEqual(DRAWN);
  });
});

describe('the sheet a guide lies on', () => {
  it('clips without a scroll box of its own, or the contents list would not stay in view', () => {
    const css = read('../paper/paper-sheet.module.css');
    expect(css).not.toMatch(/overflow: (hidden|auto|scroll)/);
  });
});
