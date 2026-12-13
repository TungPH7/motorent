/** Runs once when the server starts: checks its settings (src/config/env). */
export async function register(): Promise<void> {
  if (process.env.NEXT_RUNTIME !== 'nodejs') return;
  const { checkServerEnv } = await import('./config/env/check-server-env');
  checkServerEnv();
}
