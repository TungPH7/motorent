import { sitePageSchema, type ArticleTarget } from '@motorent/contracts/articles';

/** Search parameters that name what a new article is about. */
export const TARGET_PARAMS = { page: 'page', model: 'model' } as const;

/**
 * The target a new article is written for, from `/content/new?…`: a guide when nothing is named,
 * `?page=` one of the site's pages, `?model=` one bike model. Null for anything unreadable (an
 * unknown page, an empty model, both at once), which the editor shows as "not found".
 */
export function targetFromSearch(search: URLSearchParams): ArticleTarget | null {
  const hasPage = search.has(TARGET_PARAMS.page);
  const hasModel = search.has(TARGET_PARAMS.model);
  if (hasPage && hasModel) return null;
  if (hasPage) {
    const page = sitePageSchema.safeParse(search.get(TARGET_PARAMS.page));
    return page.success ? { kind: 'PAGE', page: page.data } : null;
  }
  if (hasModel) {
    const modelId = search.get(TARGET_PARAMS.model) ?? '';
    return modelId === '' ? null : { kind: 'MODEL', modelId };
  }
  return { kind: 'GUIDE' };
}

/** The address that opens the editor for a target that has no article yet. */
export function newArticlePath(target: ArticleTarget): string {
  switch (target.kind) {
    case 'GUIDE':
      return '/content/new';
    case 'PAGE':
      return `/content/new?${TARGET_PARAMS.page}=${target.page}`;
    case 'MODEL':
      return `/content/new?${TARGET_PARAMS.model}=${encodeURIComponent(target.modelId)}`;
  }
}
