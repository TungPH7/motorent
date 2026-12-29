import { z } from 'zod';
import { articleBodySchema } from './article-body.js';
import {
  articleKindSchema,
  articleLocaleSchema,
  guideTopicSchema,
  sitePageSchema,
} from './articles.js';
import { timestampSchema } from './dates.js';
import { entityIdSchema } from './ids.js';
import { SITE_LOCALES } from './locales.js';
import { publicImageSchema } from './public-site.js';
import { shopValueSchema } from './shop-values.js';

/** One published tab, as A1 lists them: enough to route, link and build the sitemap. */
export const publicArticleEntrySchema = z.object({
  id: entityIdSchema,
  kind: articleKindSchema,
  locale: articleLocaleSchema,
  /** The site page a PAGE article fills; null for the other kinds. */
  page: sitePageSchema.nullable(),
  /** The current slug of the bike model a MODEL article describes; null for the other kinds. */
  modelSlug: z.string().nullable(),
  /** Empty for an article without a slug of its own (a page or a model description). */
  slug: z.string(),
  title: z.string(),
  description: z.string(),
  publishedAt: timestampSchema,
  /** Slugs this tab had before, which A1 redirects (308) to `slug`. */
  formerSlugs: z.array(z.string()),
  /** The slug of each other published language, for hreflang. */
  alternates: z.partialRecord(z.enum(SITE_LOCALES), z.string()),
  /**
   * A guide's first body image, in reading order, whose photo is on the web; null for a body
   * without one, and for the other kinds. An answer without it reads as null: during a deploy, or
   * after the api alone is rolled back, the site must not lose every article for want of a picture.
   */
  cover: publicImageSchema.nullable().default(null),
  // The blog fields default like the cover does, for an answer from an api older than the site.
  /** A guide's topic; null for the other kinds. */
  topic: guideTopicSchema.nullable().default(null),
  /** A guide's author; '' when none is named, and for the other kinds. */
  authorName: z.string().default(''),
  /** When this tab first went on the web; null for a draft that never did. */
  firstPublishedAt: timestampSchema.nullable().default(null),
  /** How long a guide takes to read; null for the other kinds. */
  readingMinutes: z.int().min(1).nullable().default(null),
});
export type PublicArticleEntry = z.infer<typeof publicArticleEntrySchema>;

export const publicArticleSchema = publicArticleEntrySchema.extend({
  body: articleBodySchema,
  /** By photo id: where to load it and its size (null when unknown). */
  photos: z.record(
    entityIdSchema,
    z.object({
      url: z.url(),
      width: z.number().int().nullable(),
      height: z.number().int().nullable(),
    }),
  ),
  /** By `shopValueId`; null when the number is gone (a retired model). */
  shopValues: z.record(z.string(), shopValueSchema.nullable()),
  /** True for a draft shown through a preview address. */
  preview: z.boolean(),
});
export type PublicArticle = z.infer<typeof publicArticleSchema>;
