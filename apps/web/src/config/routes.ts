import type { SitePage } from '@motorent/contracts/articles';

/** The query of a model's page that names one of its bikes, by its plate: `?bike=43T1-000.01`. */
export const BIKE_QUERY = 'bike';

/** Where the guides are; everything about them has its address under it. */
const GUIDES = '/guides';

/**
 * The site's pages, after the language prefix: the same English segments in every language
 * (only CMS articles, the guides, get a slug per language). The one place paths are written.
 */
export const ROUTES = {
  home: '/',
  bikes: '/bikes',
  bike: (slug: string) => `/bikes/${slug}`,
  /** The same page, opened at one bike of the model. */
  bikeUnit: (slug: string, plate: string) =>
    `/bikes/${slug}?${BIKE_QUERY}=${encodeURIComponent(plate)}`,
  prices: '/prices',
  about: '/about',
  contact: '/contact',
  faq: '/faq',
  terms: '/terms',
  privacy: '/privacy',
  guides: GUIDES,
  guide: (slug: string) => `${GUIDES}/${slug}`,
  /** A page of all the guides; the first is the front page, at `guides`. */
  guidesPage: (page: number) => (page === 1 ? GUIDES : `${GUIDES}/page/${page}`),
  /** A page of one topic's guides, by the topic's slug; the first has no page segment. */
  guideTopic: (slug: string, page = 1) =>
    page === 1 ? `${GUIDES}/topics/${slug}` : `${GUIDES}/topics/${slug}/page/${page}`,
} as const;

/** The path of each site page, which a CMS article of the same page fills. */
export const PAGE_PATHS: Record<SitePage, string> = {
  ABOUT: ROUTES.about,
  CONTACT: ROUTES.contact,
  FAQ: ROUTES.faq,
  TERMS: ROUTES.terms,
  PRIVACY: ROUTES.privacy,
};

/** The site page at a path, the reverse of PAGE_PATHS (a plain map, so the client needs no schema). */
export const PATH_PAGES: ReadonlyMap<string, SitePage> = new Map(
  (Object.entries(PAGE_PATHS) as [SitePage, string][]).map(([page, path]) => [path, page]),
);
