import { useQuery } from '@tanstack/react-query';
import { articlesApi } from '../api/articles-api';
import { ARTICLE_TARGETS_KEY } from './articles-query';

/** The five pages and the bike models, each with the article written for it, if any. */
export function useArticleTargets(enabled = true) {
  return useQuery({
    queryKey: ARTICLE_TARGETS_KEY,
    queryFn: articlesApi.targets,
    enabled,
  });
}
