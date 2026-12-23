import { API_PREFIX, CSRF_HEADER, CSRF_HEADER_VALUE } from '@motorent/contracts/http';
import { problemDetailsSchema, type FieldError } from '@motorent/contracts/errors';

/** What the client needs of a zod schema, so this package takes no dependency on zod itself. */
export interface ResponseSchema<T> {
  safeParse: (value: unknown) => { success: true; data: T } | { success: false };
}

export type SendMethod = 'POST' | 'PUT';

/** The api answered with an error. `code` is its stable code, `UNKNOWN` when it sent none. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    readonly fields: readonly FieldError[] = [],
  ) {
    super(`The api answered ${status} ${code}`);
  }
}

export interface ApiClient {
  get: <T>(path: string, schema: ResponseSchema<T>) => Promise<T>;
  send: <T>(
    method: SendMethod,
    path: string,
    body: unknown,
    schema: ResponseSchema<T>,
  ) => Promise<T>;
}

export interface ApiClientOptions {
  baseUrl: string;
  token: string;
  fetch: typeof fetch;
}

export function createApiClient(options: ApiClientOptions): ApiClient {
  const root = options.baseUrl.replace(/\/+$/, '');

  async function request<T>(
    method: 'GET' | SendMethod,
    path: string,
    body: unknown,
    schema: ResponseSchema<T>,
  ): Promise<T> {
    const headers: Record<string, string> = { authorization: `Bearer ${options.token}` };
    if (method !== 'GET') {
      headers[CSRF_HEADER] = CSRF_HEADER_VALUE;
      headers['content-type'] = 'application/json';
    }
    let response: Response;
    try {
      response = await options.fetch(`${root}${API_PREFIX}${path}`, {
        method,
        headers,
        ...(method === 'GET' ? {} : { body: JSON.stringify(body) }),
      });
    } catch {
      // The cause is dropped on purpose: it may carry the request headers.
      throw new Error(`Cannot reach the api at ${root}`);
    }
    if (!response.ok) throw await errorOf(response);
    const parsed = schema.safeParse(await readJson(response));
    if (!parsed.success) throw new Error(`Unexpected answer from the api for ${method} ${path}`);
    return parsed.data;
  }

  return {
    get: (path, schema) => request('GET', path, undefined, schema),
    send: (method, path, body, schema) => request(method, path, body, schema),
  };
}

async function readJson(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    return undefined;
  }
}

async function errorOf(response: Response): Promise<ApiError> {
  const problem = problemDetailsSchema.safeParse(await readJson(response));
  return problem.success
    ? new ApiError(response.status, problem.data.code ?? 'UNKNOWN', problem.data.errors ?? [])
    : new ApiError(response.status, 'UNKNOWN');
}
