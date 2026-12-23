export interface RecordedRequest {
  url: string;
  method: string;
  headers: Record<string, string>;
  body: string | undefined;
}

export interface FakeFetch {
  fetch: typeof fetch;
  requests: RecordedRequest[];
}

/** A fetch that answers with the given responses in order and records every request. */
export function recordingFetch(responses: readonly Response[]): FakeFetch {
  const requests: RecordedRequest[] = [];
  let next = 0;
  const fake: typeof fetch = (input, init) => {
    const headers: Record<string, string> = {};
    new Headers(init?.headers).forEach((value, key) => {
      headers[key] = value;
    });
    requests.push({
      url: input instanceof Request ? input.url : String(input),
      method: init?.method ?? 'GET',
      headers,
      body: typeof init?.body === 'string' ? init.body : undefined,
    });
    const response = responses[next];
    next += 1;
    if (response === undefined) return Promise.reject(new Error('Unexpected request'));
    return Promise.resolve(response);
  };
  return { fetch: fake, requests };
}

export function jsonResponse(value: unknown, status = 200): Response {
  return new Response(JSON.stringify(value), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

export function problemResponse(status: number, code: string): Response {
  return new Response(JSON.stringify({ type: 'about:blank', title: 'Problem', status, code }), {
    status,
    headers: { 'content-type': 'application/problem+json' },
  });
}
