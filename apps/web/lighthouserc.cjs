// Lighthouse CI for the public site: every page type, five runs each (the median run is
// asserted; for TBT the median value), on the thresholds of spec §4.1. LHCI_FORM_FACTOR picks the
// column: mobile (Lighthouse's default, Moto G Power on slow 4G) or desktop; scripts/lighthouse.mjs
// runs both. Run against a site with SITE_INDEXING=true: a noindex page fails the SEO category.
const BASE_URL = (process.env.LHCI_BASE_URL ?? 'http://127.0.0.1:3000').replace(/\/+$/, '');

/**
 * The home page in two languages, the bike list, a model, the prices, the front page of the guides, a
 * topic, a guide and the FAQ. The models, the guides with their topic and the FAQ are the e2e seed's.
 */
const PAGES = [
  '/en',
  '/vi',
  '/en/bikes',
  '/en/bikes/e2e-evo',
  '/en/prices',
  '/en/guides',
  '/en/guides/topics/road-trips',
  '/en/guides/e2e-guide',
  '/en/faq',
];
// Five runs: one run in three or four lands an early FCP and doubles TBT, which a median of three
// can pick up.
const RUNS = 5;

/** Spec §4.1, per form factor: scores out of 1, times in milliseconds. */
const LIMITS = {
  mobile: {
    performance: 0.99,
    accessibility: 1,
    bestPractices: 1,
    seo: 1,
    fcp: 900,
    lcp: 2000,
    // 80 until 2026-12-24: the Next 16 / React 19 boot task alone blocks ~90–108 ms on every page in
    // Lantern on CI runners, so 80 passed only when Lantern cut that task. Owner's decision: 120.
    tbt: 120,
    cls: 0,
    speedIndex: 1100,
  },
  desktop: {
    performance: 1,
    accessibility: 0.96,
    bestPractices: 1,
    seo: 1,
    fcp: 200,
    lcp: 500,
    tbt: 10,
    cls: 0.001,
    speedIndex: 400,
  },
};

const median = (option, level = 'error') => [level, { ...option, aggregationMethod: 'median-run' }];
/** The middle value of the five runs. The median run is the one nearest the middle by FCP and time to
 * interactive, which differ by a few ms from run to run: it can be the run with the worst TBT. */
const medianValue = (option) => ['error', { ...option, aggregationMethod: 'median' }];

/** The configuration of one form factor. */
function lighthouseConfig(formFactor) {
  const limits = LIMITS[formFactor];
  return {
    ci: {
      collect: {
        url: PAGES.map((path) => `${BASE_URL}${path}`),
        numberOfRuns: RUNS,
        settings: formFactor === 'desktop' ? { preset: 'desktop' } : {},
      },
      assert: {
        assertions: {
          'categories:performance': median({ minScore: limits.performance }),
          'categories:accessibility': median({ minScore: limits.accessibility }),
          'categories:best-practices': median({ minScore: limits.bestPractices }),
          'categories:seo': median({ minScore: limits.seo }),
          // A warning only (owner's decision, 2026-12-13): against the bare Node server over
          // HTTP/1.1 the network round trips for the HTML and the CSS already take about the
          // whole budget. FCP is checked again with PageSpeed Insights on production at launch.
          'first-contentful-paint': median({ maxNumericValue: limits.fcp }, 'warn'),
          'largest-contentful-paint': median({ maxNumericValue: limits.lcp }),
          'total-blocking-time': medianValue({ maxNumericValue: limits.tbt }),
          'cumulative-layout-shift': median({ maxNumericValue: limits.cls }),
          'speed-index': median({ maxNumericValue: limits.speedIndex }),
        },
      },
      // Reports stay on the machine (CI uploads them as an artifact); nothing goes to a server.
      upload: { target: 'filesystem', outputDir: `.lighthouseci/${formFactor}` },
    },
  };
}

const formFactor = process.env.LHCI_FORM_FACTOR ?? 'mobile';
if (!(formFactor in LIMITS)) throw new Error(`LHCI_FORM_FACTOR must be mobile or desktop.`);

module.exports = lighthouseConfig(formFactor);
