import { z } from 'zod';
import {
  articleBodySchema,
  bodyHasBlankAlt,
  bodyHasBlankMapLabel,
  bodyHasBlankVideoTitle,
  bodyHasContent,
  bodyHasQuestion,
  type ArticleBody,
} from './article-body.js';
import { timestampSchema } from './dates.js';
import { entityIdSchema, personRefSchema } from './ids.js';
import { SITE_LOCALES, type SiteLocale } from './locales.js';

export const ARTICLE_KINDS = ['GUIDE', 'PAGE', 'MODEL'] as const;
export type ArticleKind = (typeof ARTICLE_KINDS)[number];
export const articleKindSchema = z.enum(ARTICLE_KINDS);

/** The fixed pages of the site that a CMS article can fill. */
export const SITE_PAGES = ['ABOUT', 'CONTACT', 'FAQ', 'TERMS', 'PRIVACY'] as const;
export type SitePage = (typeof SITE_PAGES)[number];
export const sitePageSchema = z.enum(SITE_PAGES);
/** The page made of questions and answers. */
const FAQ_PAGE: SitePage = 'FAQ';

/** The four subjects a travel guide can be filed under. */
export const GUIDE_TOPICS = ['ROAD_TRIPS', 'LICENCE_LAW', 'RENTING_RIDING', 'FOOD_OUT'] as const;
export type GuideTopic = (typeof GUIDE_TOPICS)[number];
export const guideTopicSchema = z.enum(GUIDE_TOPICS);
export const GUIDE_AUTHOR_MAX = 60;

/**
 * What a guide carries beside its tabs. It belongs to the article, not to a version: a change shows
 * on the web at once.
 */
export const guideDetailsSchema = z.strictObject({
  /** Null until someone picks one; a guide cannot be published without it. */
  topic: guideTopicSchema.nullable(),
  /** The writer's name as the web shows it; '' while unknown. */
  authorName: z.string().trim().max(GUIDE_AUTHOR_MAX),
});
export type GuideDetails = z.infer<typeof guideDetailsSchema>;

/** What each kind of article needs: its own address, and a title of its own. */
export const ARTICLE_KIND_RULES: Record<ArticleKind, { slug: boolean; title: boolean }> = {
  GUIDE: { slug: true, title: true },
  PAGE: { slug: false, title: true },
  MODEL: { slug: false, title: false },
};

/** What an article is for: a guide, one of the site's fixed pages, or one bike model's description. */
export const articleTargetSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('GUIDE') }),
  z.object({ kind: z.literal('PAGE'), page: sitePageSchema }),
  z.object({ kind: z.literal('MODEL'), modelId: entityIdSchema }),
]);
export type ArticleTarget = z.infer<typeof articleTargetSchema>;

export const ARTICLE_SLUG_MAX = 80;
export const ARTICLE_TITLE_MAX = 100;
export const ARTICLE_DESCRIPTION_MAX = 160;
/** How long a preview address works: A3 signs it for this long, A1 keeps its cookie as long. */
export const PREVIEW_TOKEN_TTL_MS = 3_600_000;

/** The tabs of an article, left to right. */
export const ARTICLE_TAB_ORDER: readonly SiteLocale[] = ['vi', 'en', 'ko', 'zh', 'ja', 'fr'];

const ARTICLE_SLUG_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;

/** Latin lower case, digits and dashes in every language, so no address needs encoding. */
export const articleSlugSchema = z
  .string()
  .min(1)
  .max(ARTICLE_SLUG_MAX)
  .refine((value) => ARTICLE_SLUG_PATTERN.test(value), { params: { key: 'slug' } });

export const articleLocaleSchema = z.enum(SITE_LOCALES);

export const ARTICLE_STATUSES = ['DRAFT', 'PUBLISHED', 'CHANGED'] as const;
export type ArticleStatus = (typeof ARTICLE_STATUSES)[number];
export const articleStatusSchema = z.enum(ARTICLE_STATUSES);

/** The languages whose draft keeps a Vietnamese back translation beside it. */
export const BACK_TRANSLATED_LOCALES = ['ko', 'zh', 'ja', 'fr'] as const;
export const BACK_TRANSLATION_MAX = 20_000;

/** True for the languages whose draft keeps a back translation. */
export function isBackTranslatedLocale(locale: string): boolean {
  return BACK_TRANSLATED_LOCALES.some((entry) => entry === locale);
}

/** A draft may lack words: only the lengths are checked here, `publishProblems` asks for the rest. */
export const saveTranslationRequestSchema = z.object({
  /** The revision the form read; null for a tab that was never saved. */
  baseRevision: z.number().int().min(0).nullable(),
  /**
   * The article `viRevision` this tab's form was loaded with. A save of a non-Vietnamese tab only
   * clears its "Vietnamese changed" label up to this number; absent leaves the label as it is.
   */
  seenViRevision: z.number().int().min(0).optional(),
  title: z.string().max(ARTICLE_TITLE_MAX),
  /** '' while there is no slug yet. */
  slug: z.union([z.literal(''), articleSlugSchema]),
  description: z.string().max(ARTICLE_DESCRIPTION_MAX),
  body: articleBodySchema,
  /**
   * Vietnamese back translation of this draft (only for `BACK_TRANSLATED_LOCALES`). Absent keeps
   * the stored one, a string replaces it, null clears it.
   */
  backTranslation: z.string().max(BACK_TRANSLATION_MAX).nullable().optional(),
});
export type SaveTranslationRequest = z.infer<typeof saveTranslationRequestSchema>;

export const createArticleRequestSchema = z.object({
  target: articleTargetSchema,
  locale: articleLocaleSchema,
  draft: saveTranslationRequestSchema.omit({ baseRevision: true, seenViRevision: true }),
});
export type CreateArticleRequest = z.infer<typeof createArticleRequestSchema>;

export const articleTranslationSchema = z.object({
  locale: articleLocaleSchema,
  title: z.string(),
  slug: z.string(),
  description: z.string(),
  /** Null when the stored body no longer parses: A2 opens the tab empty and says so. */
  body: articleBodySchema.nullable(),
  revision: z.number().int(),
  /** Vietnamese back translation of the draft; null when none (and always for vi and en). */
  backTranslation: z.string().nullable(),
  /** The `revision` the back translation was written for; null when there is none. */
  backTranslationRevision: z.number().int().nullable(),
  status: articleStatusSchema,
  /** The Vietnamese tab changed since this tab was last saved or dismissed. */
  stale: z.boolean(),
  /** What the web shows now, when the tab is published. */
  live: z
    .object({ number: z.number().int(), slug: z.string(), publishedAt: timestampSchema })
    .nullable(),
  updatedAt: timestampSchema,
  updatedBy: personRefSchema,
});
export type ArticleTranslation = z.infer<typeof articleTranslationSchema>;

export const articleSchema = z.object({
  id: entityIdSchema,
  target: articleTargetSchema,
  /** The model's current name when the target is a model, else null. */
  modelName: z.string().nullable(),
  /** The topic and author of a guide; null for the other kinds. */
  guide: guideDetailsSchema.nullable(),
  /** Counts the saves of the Vietnamese tab that changed its words. */
  viRevision: z.number().int().min(0),
  translations: z.array(articleTranslationSchema),
  createdAt: timestampSchema,
});
export type Article = z.infer<typeof articleSchema>;

export const articleListItemSchema = z.object({
  id: entityIdSchema,
  target: articleTargetSchema,
  /** The model's current name when the target is a model, else null. */
  modelName: z.string().nullable(),
  /** The first non-empty title in `ARTICLE_TAB_ORDER` (Vietnamese first); empty when no tab has one. */
  title: z.string(),
  tabs: z.array(
    z.object({ locale: articleLocaleSchema, status: articleStatusSchema, stale: z.boolean() }),
  ),
  updatedAt: timestampSchema,
});
export type ArticleListItem = z.infer<typeof articleListItemSchema>;

/** Where an article can still be written: every page and model with its article, if any. */
export const articleTargetsSchema = z.object({
  pages: z.array(z.object({ page: sitePageSchema, articleId: entityIdSchema.nullable() })),
  models: z.array(
    z.object({
      modelId: entityIdSchema,
      name: z.string(),
      retired: z.boolean(),
      articleId: entityIdSchema.nullable(),
    }),
  ),
});
export type ArticleTargets = z.infer<typeof articleTargetsSchema>;

export const articleVersionSchema = z.object({
  number: z.number().int(),
  title: z.string(),
  slug: z.string(),
  publishedAt: timestampSchema,
  publishedBy: personRefSchema,
  /** The version the web shows now. */
  live: z.boolean(),
});
export type ArticleVersion = z.infer<typeof articleVersionSchema>;

export const publishRequestSchema = z.object({ revision: z.number().int().min(0) });
export type PublishRequest = z.infer<typeof publishRequestSchema>;

export const restoreRequestSchema = z.object({ baseRevision: z.number().int().min(0) });
export type RestoreRequest = z.infer<typeof restoreRequestSchema>;

export const previewResponseSchema = z.object({ url: z.url(), expiresAt: timestampSchema });
export type PreviewResponse = z.infer<typeof previewResponseSchema>;

/** Why a tab cannot go on the web yet; A2 translates each code. A taken slug is `CONFLICT_SLUG_TAKEN`. */
export const PUBLISH_PROBLEM_CODES = {
  REQUIRED: 'REQUIRED',
  ALT_REQUIRED: 'ALT_REQUIRED',
  /** A video of the body has no title. */
  VIDEO_TITLE_REQUIRED: 'VIDEO_TITLE_REQUIRED',
  /** A map of the body has no label. */
  MAP_LABEL_REQUIRED: 'MAP_LABEL_REQUIRED',
  PHOTO_MISSING: 'PHOTO_MISSING',
  SHOP_VALUE_MISSING: 'SHOP_VALUE_MISSING',
  /** The stored body no longer matches the body schema. */
  INVALID: 'INVALID',
  /** The FAQ page needs at least one question: a level 2 heading. */
  QUESTION_REQUIRED: 'QUESTION_REQUIRED',
  /** A guide belongs to one of the topics. */
  TOPIC_REQUIRED: 'TOPIC_REQUIRED',
} as const;
export type PublishProblemCode = (typeof PUBLISH_PROBLEM_CODES)[keyof typeof PUBLISH_PROBLEM_CODES];

export type PublishProblem = {
  field: 'title' | 'slug' | 'description' | 'body' | 'topic';
  code:
    | typeof PUBLISH_PROBLEM_CODES.REQUIRED
    | typeof PUBLISH_PROBLEM_CODES.ALT_REQUIRED
    | typeof PUBLISH_PROBLEM_CODES.VIDEO_TITLE_REQUIRED
    | typeof PUBLISH_PROBLEM_CODES.MAP_LABEL_REQUIRED
    | typeof PUBLISH_PROBLEM_CODES.QUESTION_REQUIRED
    | typeof PUBLISH_PROBLEM_CODES.TOPIC_REQUIRED;
};

/**
 * What a draft still lacks to go on the web; A3 adds the checks that need the database. The slug
 * and the title are asked for only when the target's kind needs them (`ARTICLE_KIND_RULES`), and
 * the FAQ page also needs a question. A guide needs a topic, which `guide` holds (null for the
 * other kinds).
 */
export function publishProblems(
  draft: { title: string; slug: string; description: string; body: ArticleBody },
  target: ArticleTarget,
  guide: GuideDetails | null,
): PublishProblem[] {
  const rules = ARTICLE_KIND_RULES[target.kind];
  const problems: PublishProblem[] = [];
  if (rules.title && draft.title.trim() === '')
    problems.push({ field: 'title', code: PUBLISH_PROBLEM_CODES.REQUIRED });
  if (rules.slug && draft.slug === '')
    problems.push({ field: 'slug', code: PUBLISH_PROBLEM_CODES.REQUIRED });
  if (draft.description.trim() === '')
    problems.push({ field: 'description', code: PUBLISH_PROBLEM_CODES.REQUIRED });
  if (!bodyHasContent(draft.body))
    problems.push({ field: 'body', code: PUBLISH_PROBLEM_CODES.REQUIRED });
  if (bodyHasBlankAlt(draft.body))
    problems.push({ field: 'body', code: PUBLISH_PROBLEM_CODES.ALT_REQUIRED });
  if (bodyHasBlankVideoTitle(draft.body))
    problems.push({ field: 'body', code: PUBLISH_PROBLEM_CODES.VIDEO_TITLE_REQUIRED });
  if (bodyHasBlankMapLabel(draft.body))
    problems.push({ field: 'body', code: PUBLISH_PROBLEM_CODES.MAP_LABEL_REQUIRED });
  if (target.kind === 'PAGE' && target.page === FAQ_PAGE && !bodyHasQuestion(draft.body))
    problems.push({ field: 'body', code: PUBLISH_PROBLEM_CODES.QUESTION_REQUIRED });
  if (target.kind === 'GUIDE' && (guide?.topic ?? null) === null)
    problems.push({ field: 'topic', code: PUBLISH_PROBLEM_CODES.TOPIC_REQUIRED });
  return problems;
}
