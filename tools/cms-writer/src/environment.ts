export const API_URL_VARIABLE = 'MOTORENT_API_URL';
export const API_TOKEN_VARIABLE = 'MOTORENT_API_TOKEN';

export type Environment =
  { ok: true; baseUrl: string; token: string } | { ok: false; missing: string };

/** The api address and the writer token, from the environment; names the first one missing. */
export function readEnvironment(env: Record<string, string | undefined>): Environment {
  const baseUrl = env[API_URL_VARIABLE]?.trim() ?? '';
  if (baseUrl === '') return { ok: false, missing: API_URL_VARIABLE };
  const token = env[API_TOKEN_VARIABLE]?.trim() ?? '';
  if (token === '') return { ok: false, missing: API_TOKEN_VARIABLE };
  return { ok: true, baseUrl: baseUrl.replace(/\/+$/, ''), token };
}
