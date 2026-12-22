import type { SiteLocale } from '@motorent/contracts/locales';
import { useQuery } from '@tanstack/react-query';
import { articlesApi } from '../api/articles-api';
import { articleVersionsKey } from './articles-query';

/** The published versions of one language of an article, newest first; read while the list is open. */
export function useVersions(articleId: string, locale: SiteLocale, enabled: boolean) {
  return useQuery({
    queryKey: articleVersionsKey(articleId, locale),
    queryFn: () => articlesApi.versions(articleId, locale),
    enabled,
  });
}
