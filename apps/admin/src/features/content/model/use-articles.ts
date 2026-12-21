import type { ArticleKind } from '@motorent/contracts/articles';
import { useQuery } from '@tanstack/react-query';
import { articlesApi } from '../api/articles-api';
import { articleKey, articleListKey } from './articles-query';

export function useArticleList(kind: ArticleKind) {
  return useQuery({ queryKey: articleListKey(kind), queryFn: () => articlesApi.list(kind) });
}

/**
 * One article, always read fresh: the editor starts from this copy and sends its revisions back,
 * so a copy kept from an earlier visit would only cause conflicts.
 */
export function useArticle(id: string | undefined) {
  return useQuery({
    queryKey: articleKey(id ?? ''),
    queryFn: () => articlesApi.get(id ?? ''),
    enabled: id !== undefined,
    gcTime: 0,
  });
}
