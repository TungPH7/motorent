import type { PublicArticle } from '@motorent/contracts/public-articles';
import { PAGE_PATHS, ROUTES } from '~/config/routes';

/**
 * Where a draft shows, after the language prefix: a guide at its slug, a page at its own path, a
 * model description on its bike page. Null for a draft with no place (no page or model named).
 */
export function previewPath(article: PublicArticle): string | null {
  switch (article.kind) {
    case 'GUIDE':
      return ROUTES.guide(article.slug);
    case 'PAGE':
      return article.page ? PAGE_PATHS[article.page] : null;
    case 'MODEL':
      return article.modelSlug ? ROUTES.bike(article.modelSlug) : null;
  }
}
