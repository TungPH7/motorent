import { z } from 'zod';
import { articleBodySchema } from './article-body.js';
import { articleKindSchema, articleLocaleSchema } from './articles.js';
import { timestampSchema } from './dates.js';
import { entityIdSchema } from './ids.js';
import { SITE_LOCALES } from './locales.js';
import { shopValueSchema } from './shop-values.js';

/** One published tab, as A1 lists them: enough to route, link and build the sitemap. */
export const publicArticleEntrySchema = z.object({
  id: entityIdSchema,
  kind: articleKindSchema,
  locale: articleLocaleSchema,
  slug: z.string(),
  title: z.string(),
  description: z.string(),
  publishedAt: timestampSchema,
  /** Slugs this tab had before, which A1 redirects (308) to `slug`. */
  formerSlugs: z.array(z.string()),
  /** The slug of each other published language, for hreflang. */
  alternates: z.partialRecord(z.enum(SITE_LOCALES), z.string()),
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
