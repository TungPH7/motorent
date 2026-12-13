/**
 * Runs once when the server starts. A wrong or missing setting stops the server here, with every
 * problem named, instead of failing every request later (the standalone server never reads
 * next.config.ts, and Next only logs an error thrown from register()).
 */
export async function register(): Promise<void> {
  if (process.env.NEXT_RUNTIME !== 'nodejs') return;
  const { serverEnv } = await import('./config/env/server-env');
  try {
    serverEnv();
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  }
}
