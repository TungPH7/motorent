import { serverEnv } from './server-env';

/**
 * Stops the server at start when a setting is missing or wrong, naming every problem: the
 * standalone server never reads next.config.ts, and Next only logs an error thrown from register().
 * Node only (imported by instrumentation.ts on the nodejs runtime).
 */
export function checkServerEnv(): void {
  try {
    serverEnv();
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  }
}
