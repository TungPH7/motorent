import { useParams } from 'react-router';
import { useDynamicTranslations } from '~/i18n/use-dynamic-translations';
import { errorMessage } from '~/lib/http/error-message';
import { useArticle } from '../../model/use-articles';

/** /content/new starts an article; /content/:id loads the one with that id. */
export function useArticleEditorPage() {
  const t = useDynamicTranslations();
  const { id } = useParams();
  const query = useArticle(id);
  return {
    id,
    article: query.data ?? null,
    isLoading: id !== undefined && query.isPending,
    // A refetch that fails keeps the data: the editor stays, with the typing in it.
    errorText: query.isError && query.data === undefined ? errorMessage(t, query.error) : null,
    retry: () => void query.refetch(),
  };
}
