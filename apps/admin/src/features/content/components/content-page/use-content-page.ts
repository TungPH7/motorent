import { useDynamicTranslations } from '~/i18n/use-dynamic-translations';
import { errorMessage } from '~/lib/http/error-message';
import { EDITED_ARTICLE_KIND } from '../../model/articles-query';
import { useArticleList } from '../../model/use-articles';

/** The guides, newest change first (the api sorts them). */
export function useContentPage() {
  const t = useDynamicTranslations();
  const query = useArticleList(EDITED_ARTICLE_KIND);
  return {
    articles: query.data,
    isLoading: query.isPending,
    errorText: query.isError ? errorMessage(t, query.error) : null,
    retry: () => void query.refetch(),
  };
}
