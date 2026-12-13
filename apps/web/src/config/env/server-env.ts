import { z } from 'zod';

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
  /** Where photos load from (CSP img-src), space separated: the public bucket, as in A2. */
  PHOTO_ORIGINS: z
    .string()
    .optional()
    .transform((value) => (value ?? '').split(/\s+/).filter(Boolean))
    .pipe(z.array(z.url({ protocol: /^https?$/ }).transform((url) => new URL(url).origin))),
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
