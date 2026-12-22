import type { ArticleTarget } from '@motorent/contracts/articles';
import { useParams, useSearchParams } from 'react-router';
import { useDynamicTranslations } from '~/i18n/use-dynamic-translations';
import { errorMessage } from '~/lib/http/error-message';
import { targetFromSearch } from '../../model/target-from-search';
import { useArticleTargets } from '../../model/use-article-targets';
import { useArticle } from '../../model/use-articles';

/**
 * /content/new?… starts an article for the target its parameters name; /content/:id loads the one
 * with that id. A model description is the only target that needs the targets list: it gives the
 * model's name, and says whether the model exists.
 */
export function useArticleEditorPage() {
  const t = useDynamicTranslations();
  const { id } = useParams();
  const [search] = useSearchParams();
  const query = useArticle(id);
  const isNew = id === undefined;
  const newTarget = isNew ? targetFromSearch(search) : null;
  const modelId = newTarget?.kind === 'MODEL' ? newTarget.modelId : null;
  const targets = useArticleTargets(modelId !== null);
  const model = targets.data?.models.find((candidate) => candidate.modelId === modelId);

  const article = query.data ?? null;
  const target: ArticleTarget | null = isNew ? newTarget : (article?.target ?? null);
  const targetsLoading = modelId !== null && (targets.isPending || (targets.isFetching && !model));
  const targetsFailed = modelId !== null && targets.isError && targets.data === undefined;

  // A refetch that fails keeps the data: the editor stays, with the typing in it.
  const failure = query.isError && query.data === undefined ? query.error : null;
  const error = failure ?? (targetsFailed ? targets.error : null);
  return {
    id,
    article,
    target,
    modelName: article?.modelName ?? model?.name ?? null,
    isLoading: (!isNew && query.isPending) || targetsLoading,
    notFound: isNew && (newTarget === null || (modelId !== null && targets.isSuccess && !model)),
    errorText: error === null ? null : errorMessage(t, error),
    retry: () => {
      if (query.isError) void query.refetch();
      if (targetsFailed) void targets.refetch();
    },
  };
}
