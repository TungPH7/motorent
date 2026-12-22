import type { SitePage } from '@motorent/contracts/articles';

/**
 * The site's pages, after the language prefix: the same English segments in every language
 * (only CMS articles, the guides, get a slug per language). The one place paths are written.
 */
export const ROUTES = {
  home: '/',
  bikes: '/bikes',
  bike: (slug: string) => `/bikes/${slug}`,
  prices: '/prices',
  about: '/about',
  contact: '/contact',
  faq: '/faq',
  terms: '/terms',
  privacy: '/privacy',
  guides: '/guides',
  guide: (slug: string) => `/guides/${slug}`,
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
