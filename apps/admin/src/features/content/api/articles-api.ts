import {
  articleListItemSchema,
  articleSchema,
  articleTargetsSchema,
  articleVersionSchema,
  previewResponseSchema,
  type Article,
  type ArticleListItem,
  type ArticleTargets,
  type ArticleVersion,
  type CreateArticleRequest,
  type GuideDetails,
  type PreviewResponse,
  type SaveTranslationRequest,
} from '@motorent/contracts/articles';
import type { SiteLocale } from '@motorent/contracts/locales';
import { shopValueChoiceSchema, type ShopValueChoice } from '@motorent/contracts/shop-values';
import { z } from 'zod';
import { apiFetch } from '~/lib/http/api-client';

const shopValuesSchema = z.object({ data: z.array(shopValueChoiceSchema) });
const versionsSchema = z.object({ data: z.array(articleVersionSchema) });
const articleListSchema = z.object({ data: z.array(articleListItemSchema) });

const articlePath = (id: string) => `/articles/${encodeURIComponent(id)}`;
const translationPath = (id: string, locale: SiteLocale) =>
  `${articlePath(id)}/translations/${locale}`;

export const articlesApi = {
  /** Every article, of every kind, newest change first. */
  list: async (): Promise<ArticleListItem[]> =>
    (await apiFetch('/articles', { schema: articleListSchema })).data,
  targets: (): Promise<ArticleTargets> =>
    apiFetch('/articles/targets', { schema: articleTargetsSchema }),
  /** The numbers from A2 an article can show, each with what it is now. */
  shopValues: async (): Promise<ShopValueChoice[]> =>
    (await apiFetch('/articles/shop-values', { schema: shopValuesSchema })).data,
  get: (id: string): Promise<Article> => apiFetch(articlePath(id), { schema: articleSchema }),
  create: (body: CreateArticleRequest): Promise<Article> =>
    apiFetch('/articles', { method: 'POST', body, schema: articleSchema }),
  saveTranslation: (
    id: string,
    locale: SiteLocale,
    body: SaveTranslationRequest,
  ): Promise<Article> =>
    apiFetch(translationPath(id, locale), { method: 'PUT', body, schema: articleSchema }),
  /** The topic and author of a guide; the web shows them at once. */
  setGuide: (id: string, body: GuideDetails): Promise<Article> =>
    apiFetch(`${articlePath(id)}/guide`, { method: 'PUT', body, schema: articleSchema }),
  preview: (id: string, locale: SiteLocale): Promise<PreviewResponse> =>
    apiFetch(`${translationPath(id, locale)}/preview`, {
      method: 'POST',
      schema: previewResponseSchema,
    }),
  publish: (id: string, locale: SiteLocale, revision: number): Promise<Article> =>
    apiFetch(`${translationPath(id, locale)}/publish`, {
      method: 'POST',
      body: { revision },
      schema: articleSchema,
    }),
  unpublish: (id: string, locale: SiteLocale): Promise<Article> =>
    apiFetch(`${translationPath(id, locale)}/unpublish`, { method: 'POST', schema: articleSchema }),
  dismissStale: (id: string, locale: SiteLocale): Promise<Article> =>
    apiFetch(`${translationPath(id, locale)}/dismiss-stale`, {
      method: 'POST',
      schema: articleSchema,
    }),
  versions: async (id: string, locale: SiteLocale): Promise<ArticleVersion[]> =>
    (await apiFetch(`${translationPath(id, locale)}/versions`, { schema: versionsSchema })).data,
  restore: (
    id: string,
    locale: SiteLocale,
    number: number,
    baseRevision: number,
  ): Promise<Article> =>
    apiFetch(`${translationPath(id, locale)}/versions/${number}/restore`, {
      method: 'POST',
      body: { baseRevision },
      schema: articleSchema,
    }),
};
