import { HttpResponse, http } from 'msw';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { apiUrl, problem } from '~/testing/msw/handlers';
import { mswServer } from '~/testing/msw/server';
import { apiFetch, setSessionExpiredHandler } from './api-client';
import { ApiError } from './api-error';

describe('apiFetch', () => {
  afterEach(() => setSessionExpiredHandler(() => undefined));

  it('sends the CSRF header and a JSON body on POST', async () => {
    let seen: { csrf: string | null; body: unknown } | undefined;
    mswServer.use(
      http.post(apiUrl('/users'), async ({ request }) => {
        seen = { csrf: request.headers.get('x-csrf-guard'), body: await request.json() };
        return HttpResponse.json({ ok: true }, { status: 201 });
      }),
    );
    await expect(apiFetch('/users', { method: 'POST', body: { a: 1 } })).resolves.toEqual({
      ok: true,
    });
    expect(seen).toEqual({ csrf: '1', body: { a: 1 } });
  });

  it('sends a form (a photo) as multipart, with the CSRF header and no JSON type', async () => {
    let seen: { csrf: string | null; type: string | null; kind: unknown } | undefined;
    mswServer.use(
      http.post(apiUrl('/photos'), async ({ request }) => {
        const type = request.headers.get('content-type');
        const form = await request.formData();
        seen = { csrf: request.headers.get('x-csrf-guard'), type, kind: form.get('kind') };
        return HttpResponse.json({ ok: true }, { status: 201 });
      }),
    );
    const form = new FormData();
    form.set('kind', 'ODOMETER');
    await apiFetch('/photos', { method: 'POST', body: form });
    expect(seen?.csrf).toBe('1');
    expect(seen?.kind).toBe('ODOMETER');
    expect(seen?.type).toMatch(/^multipart\/form-data/);
  });

  it('turns problem+json into an ApiError with code and field errors', async () => {
    mswServer.use(
      http.post(apiUrl('/users'), () =>
        problem(409, 'CONFLICT_USERNAME_TAKEN', {
          errors: [{ field: 'username', message: 'CONFLICT_USERNAME_TAKEN' }],
        }),
      ),
    );
    const error = await apiFetch('/users', { method: 'POST', body: {} }).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({
      status: 409,
      code: 'CONFLICT_USERNAME_TAKEN',
      fieldErrors: [{ field: 'username', message: 'CONFLICT_USERNAME_TAKEN' }],
    });
  });

  it('returns undefined for 204', async () => {
    mswServer.use(http.post(apiUrl('/auth/logout'), () => new HttpResponse(null, { status: 204 })));
    await expect(apiFetch('/auth/logout', { method: 'POST' })).resolves.toBeUndefined();
  });

  it('refreshes once and retries when the access token expired', async () => {
    let refreshCalls = 0;
    let userCalls = 0;
    mswServer.use(
      http.get(apiUrl('/users'), () => {
        userCalls += 1;
        return userCalls === 1 ? problem(401, 'AUTH_REQUIRED') : HttpResponse.json({ data: [] });
      }),
      http.post(apiUrl('/auth/refresh'), () => {
        refreshCalls += 1;
        return new HttpResponse(null, { status: 204 });
      }),
    );
    await expect(apiFetch('/users', {})).resolves.toEqual({ data: [] });
    expect(refreshCalls).toBe(1);
  });

  it('shares one refresh between parallel 401s', async () => {
    let refreshCalls = 0;
    let refreshed = false;
    mswServer.use(
      http.get(apiUrl('/users'), () =>
        refreshed ? HttpResponse.json({ data: [] }) : problem(401, 'AUTH_REQUIRED'),
      ),
      http.get(apiUrl('/auth/me'), () =>
        refreshed ? HttpResponse.json({ id: '1' }) : problem(401, 'AUTH_REQUIRED'),
      ),
      http.post(apiUrl('/auth/refresh'), async () => {
        refreshCalls += 1;
        await new Promise((resolve) => setTimeout(resolve, 20));
        refreshed = true;
        return new HttpResponse(null, { status: 204 });
      }),
    );
    await Promise.all([apiFetch('/users', {}), apiFetch('/auth/me', {})]);
    expect(refreshCalls).toBe(1);
  });

  it('calls the session-expired handler when refresh fails', async () => {
    const handler = vi.fn();
    setSessionExpiredHandler(handler);
    mswServer.use(http.get(apiUrl('/users'), () => problem(401, 'AUTH_REQUIRED')));
    await expect(apiFetch('/users', {})).rejects.toMatchObject({
      status: 401,
      code: 'AUTH_REQUIRED',
    });
    expect(handler).toHaveBeenCalledOnce();
  });

  it.each([
    ['a network failure', () => HttpResponse.error(), { status: 0, code: 'NETWORK' }],
    [
      'a server error',
      () => new HttpResponse('Bad Gateway', { status: 502 }),
      { status: 502, code: 'UNKNOWN' },
    ],
    ['the rate limit', () => problem(429, 'RATE_LIMITED'), { status: 429, code: 'RATE_LIMITED' }],
  ])(
    'keeps the session when the refresh fails because of %s',
    async (_label, refresh, expected) => {
      const handler = vi.fn();
      setSessionExpiredHandler(handler);
      mswServer.use(
        http.get(apiUrl('/users'), () => problem(401, 'AUTH_REQUIRED')),
        http.post(apiUrl('/auth/refresh'), refresh),
      );
      await expect(apiFetch('/users', {})).rejects.toMatchObject(expected);
      expect(handler).not.toHaveBeenCalled();
    },
  );

  it('never refreshes for the sign-in request itself', async () => {
    let refreshCalls = 0;
    mswServer.use(
      http.post(apiUrl('/auth/login'), () => problem(401, 'AUTH_INVALID_CREDENTIALS')),
      http.post(apiUrl('/auth/refresh'), () => {
        refreshCalls += 1;
        return new HttpResponse(null, { status: 204 });
      }),
    );
    await expect(apiFetch('/auth/login', { method: 'POST', body: {} })).rejects.toMatchObject({
      code: 'AUTH_INVALID_CREDENTIALS',
    });
    expect(refreshCalls).toBe(0);
  });

  it('reports a network failure as code NETWORK', async () => {
    mswServer.use(http.get(apiUrl('/users'), () => HttpResponse.error()));
    await expect(apiFetch('/users', {})).rejects.toMatchObject({ status: 0, code: 'NETWORK' });
  });
});
