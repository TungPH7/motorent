/**
 * The site's pages, after the language prefix: the same English segments in every language
 * (only CMS articles get a slug per language, in Phase 2). The one place paths are written.
 */
export const ROUTES = {
  home: '/',
  bikes: '/bikes',
  bike: (slug: string) => `/bikes/${slug}`,
  prices: '/prices',
  privacy: '/privacy',
} as const;
