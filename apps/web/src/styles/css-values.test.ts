// @vitest-environment node
import { existsSync, globSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const SRC = join(import.meta.dirname, '..');

/**
 * Modules that hold token values themselves, each with its reason. The home story's tokens
 * (`--story-*`, light and dark) live in their own module, loaded with the story's lazy stylesheet
 * after the first paint; the home page's hero and islands have theirs on that page. In tokens.css
 * they would weigh on every page's render-blocking stylesheet. The posters' tokens (`--poster-*`)
 * are the bikes pages' alone, those of a model's page (`--stage-*` for its top, `--detail-*` for the
 * rest) are that page's and the price sign's (`--p-*`, `--pc-*` for its colours) are the prices
 * page's, for the same reason. The paints (`--paint-*`) are the real colours of the bikes, which only
 * the pages with bikes need. The newspaper's (`--paper-*`) are the guides' and the FAQ's, those of
 * its front page (`--front-*`), of a topic's (`--topic-*`), of a guide (`--guide-*`) and of the FAQ
 * (`--faq-*`) theirs.
 */
const TOKEN_MODULES = [
  'features/articles/components/faq-letters/faq-tokens.module.css',
  'features/articles/components/front-page/front-tokens.module.css',
  'features/articles/components/guide-page/guide-tokens.module.css',
  'features/articles/components/paper/paper-tokens.module.css',
  'features/articles/components/topic-page/topic-tokens.module.css',
  'features/site/components/home-page/home-tokens.module.css',
  'features/site/components/home-story/story-tokens.module.css',
  'features/bikes/components/bike-detail-page/detail-tokens.module.css',
  'features/bikes/components/poster-board/board-tokens.module.css',
  'features/bikes/components/poster-board/poster-tokens.module.css',
  'features/bikes/components/unit-stage/stage-tokens.module.css',
  'features/prices/components/price-page/price-tokens.module.css',
  'lib/bikes/paint-tokens.module.css',
];

const sheets = globSync('**/*.module.css', { cwd: SRC })
  .map((path) => path.replaceAll('\\', '/'))
  .map((path) => [path, readFileSync(`${SRC}/${path}`, 'utf8')] as const);

/** Lengths, durations and colours belong in tokens.css. */
const RAW_VALUE = /\b\d+(\.\d+)?(px|rem|em|ms|s|vh|vw)\b|#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(/i;

/** Places a token cannot go, each with its reason. */
const ALLOWED = [
  /^@media\b/, // custom properties do not work in media queries
];

/** Each line of a module, outside TOKEN_MODULES, that writes a raw value. */
function offenders(modules: readonly (readonly [string, string])[]): string[] {
  return modules
    .filter(([path]) => !TOKEN_MODULES.includes(path))
    .flatMap(([path, css]) =>
      css
        .replace(/\/\*[\s\S]*?\*\//g, '')
        .split('\n')
        .map((line) => line.trim())
        .filter((line) => RAW_VALUE.test(line) && !ALLOWED.some((rule) => rule.test(line)))
        .map((line) => `${path}: ${line}`),
    );
}

describe('CSS modules', () => {
  it('use tokens for every length, duration and colour', () => {
    expect(sheets.length).toBeGreaterThan(0);
    expect(offenders(sheets)).toEqual([]);
  });

  it('break lines between phrases in Japanese alone: Korean keeps its words whole (base.css)', () => {
    const selectors = sheets.flatMap(([path, css]) =>
      [...css.matchAll(/([^{};/]+)\{[^{}]*word-break:\s*auto-phrase/g)].flatMap(([, list = '']) =>
        list.split(',').map((selector) => `${path}: ${selector.trim()}`),
      ),
    );
    expect(selectors.length).toBeGreaterThan(0);
    expect(selectors.filter((selector) => !selector.endsWith(':lang(ja)'))).toEqual([]);
  });

  it('skip only the token modules, which exist', () => {
    for (const path of TOKEN_MODULES) expect(existsSync(join(SRC, path)), path).toBe(true);
    const raw = '.a {\n  color: #e11d2e;\n}';
    expect(offenders([[TOKEN_MODULES[0] ?? '', raw]])).toEqual([]);
    expect(offenders([['features/site/components/home-story/home-story.module.css', raw]])).toEqual(
      ['features/site/components/home-story/home-story.module.css: color: #e11d2e;'],
    );
  });
});
