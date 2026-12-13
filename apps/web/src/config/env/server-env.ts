import { z } from 'zod';

/** IndexNow's rule for a key (indexnow.org/documentation). */
export const INDEXNOW_KEY_PATTERN = /^[A-Za-z0-9-]{8,128}$/;

const serverEnvSchema = z.object({
  /** Where the server reaches the api (inside the stack: http://motorent-api:3000). */
  API_URL: z.url(),
  /** The site's public origin, for absolute links (§6.9: the domain lives in the environment). */
  SITE_URL: z.url({ protocol: /^https?$/ }).transform((value) => new URL(value).origin),
  /** Only "true" lets search engines index the site (§6.10: off until launch). */
  SITE_INDEXING: z
    .string()
    .optional()
    .transform((value) => value === 'true'),
  /** The public photo bucket, as the api's S3_PUBLIC_BASE_URL; empty: the site shows no photos. */
  S3_PUBLIC_BASE_URL: z
    .string()
    .optional()
    .transform((value) => value || undefined)
    .pipe(z.url({ protocol: /^https?$/ }).optional()),
  /** IndexNow's key (8–128 letters, digits or dashes), served as /<key>.txt; empty: none. */
  INDEXNOW_KEY: z
    .string()
    .optional()
    .transform((value) => value || undefined)
    .pipe(z.string().regex(INDEXNOW_KEY_PATTERN).optional()),
});

export type ServerEnv = z.output<typeof serverEnvSchema>;

/** Reads the server's settings; throws naming every variable that is missing or wrong. */
export function parseServerEnv(source: Record<string, string | undefined>): ServerEnv {
  const result = serverEnvSchema.safeParse(source);
  if (!result.success) {
    const problems = result.error.issues.map(
      (issue) => `${issue.path.join('.')}: ${issue.message}`,
    );
    throw new Error(`Invalid server environment: ${problems.join('; ')}`);
  }
  return result.data;
}

let cached: ServerEnv | undefined;

/** The settings of the running server, read once (at request time: never baked into the build). */
export function serverEnv(): ServerEnv {
  cached ??= parseServerEnv(process.env);
  return cached;
}
