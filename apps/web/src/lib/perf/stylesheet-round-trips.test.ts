import { describe, expect, it } from 'vitest';
import {
  firstRoundTripBytes,
  manifestRoutes,
  stylesheetOverruns,
  uncheckedReasons,
} from './stylesheet-round-trips';

describe('firstRoundTripBytes', () => {
  it('gives each stylesheet its share of a round trip on slow 4G, in whole TCP segments', () => {
    expect(firstRoundTripBytes(3)).toBe(10_220);
    expect(firstRoundTripBytes(4)).toBe(7_300);
    expect(firstRoundTripBytes(5)).toBe(5_840);
  });

  it('never gives more than the first TCP window, however few stylesheets load', () => {
    expect(firstRoundTripBytes(1)).toBe(14_600);
    expect(firstRoundTripBytes(2)).toBe(14_600);
  });
});

describe('stylesheetOverruns', () => {
  // The four stylesheets of the home page in CI run 52005726077 (transfer sizes, headers included).
  const homeBefore = [
    { file: 'static/chunks/3my6_qtxulglx.css', bytes: 2_547 },
    { file: 'static/chunks/2wnzdv-if4e1r.css', bytes: 4_446 },
    { file: 'static/chunks/1_13-oz675o3r.css', bytes: 7_396 },
    { file: 'static/chunks/0rlfgyb5gr6uw.css', bytes: 2_777 },
  ];

  it('names a stylesheet bigger than its share of the first round trip', () => {
    expect(stylesheetOverruns([{ route: '/[locale]/page', stylesheets: homeBefore }])).toEqual([
      {
        route: '/[locale]/page',
        file: 'static/chunks/1_13-oz675o3r.css',
        bytes: 7_396,
        limit: 7_300,
        count: 4,
      },
    ]);
  });

  it('lets the same stylesheet through on a route that loads fewer of them', () => {
    expect(
      stylesheetOverruns([{ route: '/[locale]/prices/page', stylesheets: homeBefore.slice(0, 3) }]),
    ).toEqual([]);
  });

  it('lets through a route without stylesheets', () => {
    expect(stylesheetOverruns([{ route: '/[locale]/[...rest]/page', stylesheets: [] }])).toEqual(
      [],
    );
  });
});

describe('manifestRoutes', () => {
  const css = (path: string, inlined = false) => ({ path, inlined });
  // The shape Next 16.4.6 writes into page_client-reference-manifest.js (globalThis.__RSC_MANIFEST).
  const manifest = {
    '/[locale]/prices/page': {
      entryCSSFiles: {
        '[project]/node_modules/next/dist/client/components/builtin/global-error': [],
        '[project]/apps/web/src/app/[locale]/layout': [css('static/chunks/a.css')],
        '[project]/apps/web/src/app/[locale]/not-found': [css('static/chunks/a.css')],
        '[project]/apps/web/src/app/[locale]/prices/page': [
          css('static/chunks/a.css'),
          css('static/chunks/b.css'),
          css('static/chunks/inlined.css', true),
        ],
      },
    },
  };

  it("lists each page's, error's and not-found's stylesheets, leaving out the inlined ones", () => {
    expect(manifestRoutes(manifest, 'prices')).toEqual([
      { route: '/[locale]/not-found', files: ['static/chunks/a.css'] },
      { route: '/[locale]/prices/page', files: ['static/chunks/a.css', 'static/chunks/b.css'] },
    ]);
  });

  it('reads a page, error or not-found at the root of the app folder too', () => {
    const root = {
      '/page': { entryCSSFiles: { '[project]/apps/web/src/app/page': [css('r.css')] } },
    };
    expect(manifestRoutes(root, 'root')).toEqual([{ route: '/page', files: ['r.css'] }]);
  });

  it('fails on a manifest that sets no global, or entries in another shape', () => {
    expect(() => manifestRoutes(undefined, 'prices/page_client-reference-manifest.js')).toThrow(
      'prices/page_client-reference-manifest.js: no __RSC_MANIFEST',
    );
    expect(() => manifestRoutes({ '/[locale]/page': {} }, 'home')).toThrow(
      'home: no entryCSSFiles',
    );
    expect(() =>
      manifestRoutes({ '/[locale]/page': { entryCSSFiles: { x: [{ file: 'a.css' }] } } }, 'home'),
    ).toThrow('home: x lists a stylesheet without a path');
  });
});

describe('uncheckedReasons', () => {
  const home = { route: '/[locale]/page', stylesheets: [{ file: 'a.css', bytes: 1_000 }] };

  it('has nothing to say when the home page was read', () => {
    expect(uncheckedReasons([home])).toEqual([]);
  });

  it('says so when the build gave no page at all, instead of passing on nothing', () => {
    expect(uncheckedReasons([])).toEqual([
      'No page found in the build manifests: has Next changed their format?',
    ]);
  });

  it('says so when the home page is missing', () => {
    expect(uncheckedReasons([{ ...home, route: '/[locale]/prices/page' }])).toEqual([
      'No stylesheets found for /[locale]/page, the home page: has Next changed its manifests?',
    ]);
  });
});
