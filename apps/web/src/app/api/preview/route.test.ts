// @vitest-environment node
import { PREVIEW_TOKEN_TTL_MS } from '@motorent/contracts/articles';
import { HttpResponse, http } from 'msw';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import en from '../../../../messages/en.json';
import fr from '../../../../messages/fr.json';
import ko from '../../../../messages/ko.json';
import { articleFixture, apiUrl } from '~/testing/msw/public-api';
import { server } from '~/testing/msw/server';

const enable = vi.fn();
const setCookie = vi.fn();
const redirect = vi.fn((url: string): never => {
  throw new Error(`NEXT_REDIRECT ${url}`);
});

vi.mock('next/headers', () => ({
  draftMode: () => Promise.resolve({ enable }),
  cookies: () => Promise.resolve({ set: setCookie }),
}));
vi.mock('next/navigation', () => ({ redirect }));

beforeEach(() => {
  vi.resetModules();
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
});
afterEach(() => {
  vi.clearAllMocks();
  vi.unstubAllEnvs();
});

const TOKEN = 'signed.token';
const call = async (query: string, headers: Record<string, string> = {}) => {
  const { GET } = await import('./route');
  return GET(new Request(`https://site.test/api/preview${query}`, { headers }));
};

describe('GET /api/preview', () => {
  it('enables draft mode for a valid token and redirects to the draft', async () => {
    vi.stubEnv('SITE_URL', 'http://localhost:3000');
    let asked: string | undefined;
    server.use(
      http.get(apiUrl('/article-previews/:token'), ({ params }) => {
        asked = String(params['token']);
        return HttpResponse.json(articleFixture({ locale: 'fr', slug: 'rouler', preview: true }));
      }),
    );
    await expect(call(`?token=${TOKEN}`)).rejects.toThrow('NEXT_REDIRECT /fr/guides/rouler');
    expect(asked).toBe(TOKEN);
    expect(enable).toHaveBeenCalledOnce();
    expect(setCookie).toHaveBeenCalledWith('motorent-preview', TOKEN, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      secure: false,
      maxAge: PREVIEW_TOKEN_TTL_MS / 1000,
    });
    expect(redirect.mock.calls[0]?.[0]).not.toContain(TOKEN);
  });

  it('redirects the draft of a page or a model description to its own page', async () => {
    vi.stubEnv('SITE_URL', 'http://localhost:3000');
    server.use(
      http.get(apiUrl('/article-previews/:token'), () =>
        HttpResponse.json(
          articleFixture({ kind: 'PAGE', page: 'TERMS', locale: 'fr', slug: '', preview: true }),
        ),
      ),
    );
    await expect(call(`?token=${TOKEN}`)).rejects.toThrow('NEXT_REDIRECT /fr/terms');

    server.use(
      http.get(apiUrl('/article-previews/:token'), () =>
        HttpResponse.json(
          articleFixture({
            kind: 'MODEL',
            modelSlug: 'e2e-evo',
            locale: 'vi',
            slug: '',
            preview: true,
          }),
        ),
      ),
    );
    await expect(call(`?token=${TOKEN}`)).rejects.toThrow('NEXT_REDIRECT /vi/bikes/e2e-evo');
  });

  it('refuses a draft with no place to show it, as it refuses a bad token', async () => {
    server.use(
      http.get(apiUrl('/article-previews/:token'), () =>
        HttpResponse.json(
          articleFixture({ kind: 'MODEL', modelSlug: null, slug: '', preview: true }),
        ),
      ),
    );
    const response = await call(`?token=${TOKEN}`);
    expect(response.status).toBe(404);
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(await response.text()).toBe(en.preview.invalid);
    expect(enable).not.toHaveBeenCalled();
    expect(setCookie).not.toHaveBeenCalled();
  });

  it('marks the cookie secure when the site is https', async () => {
    vi.stubEnv('SITE_URL', 'https://motorent.example');
    server.use(
      http.get(apiUrl('/article-previews/:token'), () =>
        HttpResponse.json(articleFixture({ preview: true })),
      ),
    );
    await expect(call(`?token=${TOKEN}`)).rejects.toThrow('NEXT_REDIRECT');
    expect(setCookie.mock.calls[0]?.[2]).toMatchObject({ secure: true });
  });

  it('refuses a token the api does not know with a 401 that says to open it again', async () => {
    server.use(
      http.get(apiUrl('/article-previews/:token'), () => new HttpResponse(null, { status: 404 })),
    );
    const response = await call(`?token=bad`);
    expect(response.status).toBe(401);
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(await response.text()).toBe(en.preview.invalid);
    expect(enable).not.toHaveBeenCalled();
    expect(setCookie).not.toHaveBeenCalled();
  });

  it('refuses a missing token without asking the api', async () => {
    const response = await call('');
    expect(response.status).toBe(401);
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(await response.text()).toBe(en.preview.invalid);
    expect(enable).not.toHaveBeenCalled();
  });

  it('answers 503 with a "try again" text when the api is down or fails', async () => {
    server.use(http.get(apiUrl('/article-previews/:token'), () => HttpResponse.error()));
    const down = await call(`?token=${TOKEN}`);
    expect(down.status).toBe(503);
    expect(down.headers.get('cache-control')).toBe('no-store');
    expect(await down.text()).toBe(en.preview.unavailable);

    server.use(
      http.get(apiUrl('/article-previews/:token'), () => new HttpResponse(null, { status: 500 })),
    );
    const failing = await call(`?token=${TOKEN}`);
    expect(failing.status).toBe(503);
    expect(await failing.text()).toBe(en.preview.unavailable);
    expect(enable).not.toHaveBeenCalled();
    expect(setCookie).not.toHaveBeenCalled();
  });

  it('answers in the language of Accept-Language, English when none is a site language', async () => {
    server.use(
      http.get(apiUrl('/article-previews/:token'), () => new HttpResponse(null, { status: 404 })),
    );
    const korean = await call('?token=bad', { 'accept-language': 'ko-KR,ko;q=0.9,en;q=0.5' });
    expect(await korean.text()).toBe(ko.preview.invalid);
    expect(korean.headers.get('content-language')).toBe('ko');
    const other = await call('?token=bad', { 'accept-language': 'de-DE' });
    expect(await other.text()).toBe(en.preview.invalid);

    server.use(http.get(apiUrl('/article-previews/:token'), () => HttpResponse.error()));
    const french = await call('?token=x', { 'accept-language': 'fr' });
    expect(french.status).toBe(503);
    expect(await french.text()).toBe(fr.preview.unavailable);
  });
});
