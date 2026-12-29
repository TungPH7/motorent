import { describe, expect, it } from 'vitest';
import type { Locale } from '~/config/i18n';
import { GUIDES_PER_PAGE } from '~/lib/articles/guide-pages';
import { articleEntryFixture } from '~/testing/msw/public-api';
import { languageTargets } from './language-targets';
import { pathInLanguage } from './path-in-language';

const roads = (locale: Locale, count: number) =>
  Array.from({ length: count }, (_, index) =>
    articleEntryFixture({ locale, topic: 'ROAD_TRIPS', slug: `${locale}-${index}` }),
  );
const law = articleEntryFixture({ locale: 'en', topic: 'LICENCE_LAW', slug: 'papers' });
/** English has two pages of road trips and a law page, Vietnamese one page, Korean no guide. */
const targets = languageTargets(
  [...roads('en', GUIDES_PER_PAGE + 1), law, ...roads('vi', 2)],
  'en',
);

describe('the language links on the pages that list guides', () => {
  it('stay on the page where the language has it', () => {
    expect(pathInLanguage('/guides', 'vi', targets)).toBe('/guides');
    expect(pathInLanguage('/guides/topics/road-trips', 'vi', targets)).toBe(
      '/guides/topics/road-trips',
    );
  });

  it.each(['/guides/page/2', '/guides/topics/road-trips/page/2', '/guides/topics/licence-and-law'])(
    'from %s go to the front page of a language without that page',
    (path) => {
      expect(pathInLanguage(path, 'en', targets)).toBe(path);
      expect(pathInLanguage(path, 'vi', targets)).toBe('/guides');
      expect(pathInLanguage(path, 'ko', targets)).toBe('/');
    },
  );

  it('take a guide whose slug is "page" or "topics" for the guide it is', () => {
    const named = languageTargets(
      ['page', 'topics'].map((slug) =>
        articleEntryFixture({ slug, alternates: { en: slug, vi: `${slug}-vi` } }),
      ),
      'en',
    );
    expect(pathInLanguage('/guides/page', 'vi', named)).toBe('/guides/page-vi');
    expect(pathInLanguage('/guides/topics', 'vi', named)).toBe('/guides/topics-vi');
  });
});
