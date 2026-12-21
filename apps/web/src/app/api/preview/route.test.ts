// @vitest-environment node
import { PREVIEW_TOKEN_TTL_MS } from '@motorent/contracts/articles';
import { HttpResponse, http } from 'msw';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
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
const call = async (query: string) => {
  const { GET } = await import('./route');
  return GET(new Request(`https://site.test/api/preview${query}`));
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

  it('refuses a bad token', async () => {
    server.use(
      http.get(apiUrl('/article-previews/:token'), () => new HttpResponse(null, { status: 404 })),
    );
    const response = await call(`?token=bad`);
    expect(response.status).toBe(401);
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect((await response.text()).length).toBeGreaterThan(0);
    expect(enable).not.toHaveBeenCalled();
    expect(setCookie).not.toHaveBeenCalled();
  });

  it('refuses a missing token without asking the api', async () => {
    const response = await call('');
    expect(response.status).toBe(401);
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(enable).not.toHaveBeenCalled();
  });

  it('refuses when the api is down', async () => {
    server.use(http.get(apiUrl('/article-previews/:token'), () => HttpResponse.error()));
    expect((await call(`?token=${TOKEN}`)).status).toBe(401);
    expect(enable).not.toHaveBeenCalled();
  });
});
