import { ERROR_CODES } from '@motorent/contracts/errors';
import { problemDetailsSchema } from '@motorent/contracts/errors';
import { API_PREFIX, CSRF_HEADER, CSRF_HEADER_VALUE } from '@motorent/contracts/http';
import type { z } from 'zod';
import { ApiError } from './api-error';

export interface ApiFetchInit<T> {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  /** Parses the response body; without it the body is returned unchecked. */
  schema?: z.ZodType<T>;
  /** Ends the request (a timeout); it then fails as a dropped network does (status 0). */
  signal?: AbortSignal;
}

/** Requests whose 401 is an answer, not an expired access token. */
const NO_REFRESH_PATHS = new Set(['/auth/login', '/auth/refresh']);
const REFRESH_PATH = '/auth/refresh';

let onSessionExpired: () => void = () => undefined;
/** Bumped after each successful refresh; a request that started before it just retries. */
let refreshGeneration = 0;
let refreshing: Promise<boolean> | null = null;

/** Called when a refresh answers 401; the router sends the user to the sign-in page. */
export function setSessionExpiredHandler(handler: () => void): void {
  onSessionExpired = handler;
}

function url(path: string): string {
  return new URL(`${API_PREFIX}${path}`, window.location.origin).toString();
}

/** The request body: a form (a photo) goes as multipart, with the type and boundary fetch sets. */
function encode(body: unknown): BodyInit | null {
  if (body === undefined) return null;
  return body instanceof FormData ? body : JSON.stringify(body);
}

const JSON_TYPE = 'application/json';
/** A file the api sends as bytes (a photo, a depth map); its errors still come as problem+json. */
const ANY_TYPE = '*/*';

function send(
  path: string,
  method: string,
  body: unknown,
  signal?: AbortSignal,
  accept = JSON_TYPE,
): Promise<Response> {
  const headers = new Headers({ Accept: accept });
  if (method !== 'GET') headers.set(CSRF_HEADER, CSRF_HEADER_VALUE);
  if (body !== undefined && !(body instanceof FormData)) {
    headers.set('Content-Type', JSON_TYPE);
  }
  return fetch(url(path), {
    method,
    headers,
    credentials: 'same-origin',
    body: encode(body),
    signal: signal ?? null,
  }).catch((cause: unknown) => {
    throw new ApiError(0, 'NETWORK', [], { cause });
  });
}

async function toApiError(response: Response): Promise<ApiError> {
  const text = await response.text().catch(() => '');
  try {
    const parsed = problemDetailsSchema.safeParse(JSON.parse(text));
    if (parsed.success) {
      return new ApiError(response.status, parsed.data.code ?? 'UNKNOWN', parsed.data.errors ?? []);
    }
  } catch {
    // Not JSON (a proxy error page, for instance).
  }
  return new ApiError(response.status, 'UNKNOWN');
}

/**
 * One refresh at a time; parallel 401s wait for the same one. Resolves false only when the api says the
 * session is over (401); a network failure, a 5xx or a 429 rejects with that ApiError and keeps the
 * session, so a weak connection or a deploy never signs anyone out.
 */
function refreshOnce(): Promise<boolean> {
  refreshing ??= send(REFRESH_PATH, 'POST', undefined)
    .then(async (response) => {
      if (response.ok) {
        refreshGeneration += 1;
        return true;
      }
      if (response.status !== 401) throw await toApiError(response);
      onSessionExpired();
      return false;
    })
    .finally(() => {
      refreshing = null;
    });
  return refreshing;
}

async function readBody<T>(response: Response, schema: z.ZodType<T> | undefined): Promise<T> {
  const text = await response.text();
  if (text.length === 0) return undefined as T;
  const data: unknown = JSON.parse(text);
  if (!schema) return data as T;
  const parsed = schema.safeParse(data);
  if (!parsed.success) throw new ApiError(response.status, 'UNKNOWN', [], { cause: parsed.error });
  return parsed.data;
}

/**
 * Calls the api: `path` without the `/api/v1` prefix (e.g. '/users'). Sends JSON (or a FormData as
 * multipart) and the CSRF header on
 * every write, uses the session cookies, and turns problem+json into ApiError. An expired access token
 * (401 AUTH_REQUIRED) triggers one shared refresh and one retry. If the refresh is refused, the
 * session-expired handler runs and the original error is thrown; if it cannot get through, its error is.
 */
export async function apiFetch<T>(path: string, init: ApiFetchInit<T> = {}): Promise<T> {
  const response = await request(path, init, JSON_TYPE);
  return readBody(response, init.schema);
}

/**
 * Like apiFetch, for a file the api sends as bytes (a model photo or its depth map): same session,
 * refresh and errors (problem+json → ApiError); a connection cut while reading is NETWORK.
 */
export async function apiFetchBlob(
  path: string,
  init: Omit<ApiFetchInit<never>, 'schema'> = {},
): Promise<Blob> {
  const response = await request(path, init, ANY_TYPE);
  return response.blob().catch((cause: unknown) => {
    throw new ApiError(0, 'NETWORK', [], { cause });
  });
}

/** Sends a request, with one refresh and one retry on an expired access token; ok or it throws. */
async function request(
  path: string,
  init: Omit<ApiFetchInit<unknown>, 'schema'>,
  accept: string,
): Promise<Response> {
  const method = init.method ?? 'GET';
  const generation = refreshGeneration;
  let response = await send(path, method, init.body, init.signal, accept);

  if (response.status === 401 && !NO_REFRESH_PATHS.has(path)) {
    const error = await toApiError(response);
    if (error.code !== ERROR_CODES.AUTH_REQUIRED) throw error;
    const renewed = generation !== refreshGeneration || (await refreshOnce());
    if (!renewed) throw error;
    response = await send(path, method, init.body, init.signal, accept);
  }

  if (!response.ok) throw await toApiError(response);
  return response;
}
