import {
  SITE_PAGES,
  type ArticleListItem,
  type ArticleTarget,
  type ArticleTargets,
} from '@motorent/contracts/articles';
import { useDynamicTranslations, type DynamicTranslate } from '~/i18n/use-dynamic-translations';
import { errorMessage } from '~/lib/http/error-message';
import { newArticlePath } from '../../model/target-from-search';
import { useArticleList } from '../../model/use-articles';
import { useArticleTargets } from '../../model/use-article-targets';

/** One line of the pages or the models section: a target, and the article written for it, if any. */
export interface TargetRow {
  key: string;
  name: string;
  retired: boolean;
  /** The article's editor, or the editor that starts one. */
  to: string;
  article: ArticleListItem | null;
}

type ArticlesById = ReadonlyMap<string, ArticleListItem>;

function rowOf(
  target: ArticleTarget,
  name: string,
  retired: boolean,
  articleId: string | null,
  articles: ArticlesById,
): TargetRow {
  return {
    key: JSON.stringify(target),
    name,
    retired,
    to: articleId === null ? newArticlePath(target) : `/content/${encodeURIComponent(articleId)}`,
    article: articleId === null ? null : (articles.get(articleId) ?? null),
  };
}

/** The five pages in the order of `SITE_PAGES`, whatever order the api answers in. */
export function pageRowsOf(
  targets: ArticleTargets,
  articles: ArticlesById,
  t: DynamicTranslate,
): TargetRow[] {
  return SITE_PAGES.map((page) =>
    rowOf(
      { kind: 'PAGE', page },
      t(`content.pages.${page}`),
      false,
      targets.pages.find((candidate) => candidate.page === page)?.articleId ?? null,
      articles,
    ),
  );
}

/** The models, each named by the model and never by the title of its article. */
export function modelRowsOf(targets: ArticleTargets, articles: ArticlesById): TargetRow[] {
  return targets.models.map(({ modelId, name, retired, articleId }) =>
    rowOf({ kind: 'MODEL', modelId }, name, retired, articleId, articles),
  );
}

/** The three sections of the Content screen: the pages, the guides (newest change first), the models. */
export function useContentPage() {
  const t = useDynamicTranslations();
  const list = useArticleList();
  const targets = useArticleTargets();
  const articles: ArticlesById = new Map((list.data ?? []).map((item) => [item.id, item]));
  return {
    guides: (list.data ?? []).filter((item) => item.target.kind === 'GUIDE'),
    pageRows: targets.data === undefined ? [] : pageRowsOf(targets.data, articles, t),
    modelRows: targets.data === undefined ? [] : modelRowsOf(targets.data, articles),
    isLoading: list.isPending || targets.isPending,
    loaded: list.isSuccess && targets.isSuccess,
    errorText:
      list.isError || targets.isError ? errorMessage(t, list.error ?? targets.error) : null,
    retry: () => {
      if (list.isError) void list.refetch();
      if (targets.isError) void targets.refetch();
    },
  };
}
