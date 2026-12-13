import { z } from 'zod';

/** The build this page runs; /version.json names the build deployed now. */
export const APP_BUILD_ID: string = __APP_BUILD_ID__;

/** How often an open page asks whether a newer build was deployed. */
export const APP_UPDATE_CHECK_MS = 5 * 60 * 1000;

const versionFileSchema = z.object({ build: z.string().min(1) });

/** The build deployed now; null when it cannot be read (offline, an error, an odd answer). */
export async function fetchServedBuild(): Promise<string | null> {
  try {
    const response = await fetch('/version.json', { cache: 'no-store' });
    if (!response.ok) return null;
    const parsed = versionFileSchema.safeParse(await response.json());
    return parsed.success ? parsed.data.build : null;
  } catch {
    return null;
  }
}
