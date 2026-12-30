import type { GuideTopic } from '@motorent/contracts/articles';
import { describe, expect, it } from 'vitest';
import type { Locale } from '~/config/i18n';
import { ROUTES } from '~/config/routes';
import { GUIDES_PER_PAGE } from '~/lib/articles/guide-pages';
import { articleEntryFixture } from '~/testing/msw/public-api';
import { guideListLanguagePaths, guideLists } from './guide-paths';

const guides = (count: number, locale: Locale, topic: GuideTopic | null = null) =>
  Array.from({ length: count }, () => articleEntryFixture({ locale, topic }));

const TWO_PAGES = GUIDES_PER_PAGE + 1;
const ROADS = ROUTES.guideTopic('road-trips');
const LAW = ROUTES.guideTopic('licence-and-law');

describe('the pages that list guides', () => {
  const entries = [
    ...guides(TWO_PAGES, 'en', 'ROAD_TRIPS'),
    ...guides(1, 'vi', 'ROAD_TRIPS'),
    ...guides(GUIDES_PER_PAGE, 'vi', 'LICENCE_LAW'),
    ...guides(1, 'ja'),
  ];

  it('are listed with the languages that have that very page, in the order of the site', () => {
    expect(guideLists(entries)).toEqual([
      { path: '/guides', locales: ['en', 'ja', 'vi'] },
      { path: '/guides/page/2', locales: ['en', 'vi'] },
      { path: ROADS, locales: ['en', 'vi'] },
      { path: `${ROADS}/page/2`, locales: ['en'] },
      { path: LAW, locales: ['vi'] },
    ]);
    expect(guideLists([])).toEqual([]);
  });

  it('are at the same path in each of those languages', () => {
    expect(guideListLanguagePaths(entries, '/guides/page/2')).toEqual({
      en: '/guides/page/2',
      vi: '/guides/page/2',
    });
    expect(guideListLanguagePaths(entries, LAW)).toEqual({ vi: LAW });
    expect(guideListLanguagePaths(entries, '/guides/page/3')).toEqual({});
  });
});
