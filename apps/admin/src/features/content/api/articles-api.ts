import {
  articleListItemSchema,
  articleSchema,
  previewResponseSchema,
  type Article,
  type ArticleKind,
  type ArticleListItem,
  type CreateArticleRequest,
  type PreviewResponse,
  type SaveTranslationRequest,
} from '@motorent/contracts/articles';
import type { SiteLocale } from '@motorent/contracts/locales';
import { z } from 'zod';
import { apiFetch } from '~/lib/http/api-client';

const articleListSchema = z.object({ data: z.array(articleListItemSchema) });

const articlePath = (id: string) => `/articles/${encodeURIComponent(id)}`;
const translationPath = (id: string, locale: SiteLocale) =>
  `${articlePath(id)}/translations/${locale}`;

export const articlesApi = {
  list: async (kind: ArticleKind): Promise<ArticleListItem[]> =>
    (await apiFetch(`/articles?kind=${kind}`, { schema: articleListSchema })).data,
  get: (id: string): Promise<Article> => apiFetch(articlePath(id), { schema: articleSchema }),
  create: (body: CreateArticleRequest): Promise<Article> =>
    apiFetch('/articles', { method: 'POST', body, schema: articleSchema }),
  saveTranslation: (
    id: string,
    locale: SiteLocale,
    body: SaveTranslationRequest,
  ): Promise<Article> =>
    apiFetch(translationPath(id, locale), { method: 'PUT', body, schema: articleSchema }),
  preview: (id: string, locale: SiteLocale): Promise<PreviewResponse> =>
    apiFetch(`${translationPath(id, locale)}/preview`, {
      method: 'POST',
      schema: previewResponseSchema,
    }),
};
