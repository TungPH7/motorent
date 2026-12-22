/**
 * The site's pages, after the language prefix: the same English segments in every language
 * (only CMS articles, the guides, get a slug per language). The one place paths are written.
 */
export const ROUTES = {
  home: '/',
  bikes: '/bikes',
  bike: (slug: string) => `/bikes/${slug}`,
  prices: '/prices',
  privacy: '/privacy',
  guides: '/guides',
  guide: (slug: string) => `/guides/${slug}`,
} as const;
