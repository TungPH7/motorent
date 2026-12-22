// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest';

const disable = vi.fn();
const deleteCookie = vi.fn();
const redirect = vi.fn((url: string): never => {
  throw new Error(`NEXT_REDIRECT ${url}`);
});

vi.mock('next/headers', () => ({
  draftMode: () => Promise.resolve({ disable }),
  cookies: () => Promise.resolve({ delete: deleteCookie }),
}));
vi.mock('next/navigation', () => ({ redirect }));

afterEach(() => vi.clearAllMocks());

const exit = async (query: string) => {
  const { GET } = await import('./route');
  return GET(new Request(`https://site.test/api/preview/exit${query}`));
};

describe('GET /api/preview/exit', () => {
  it('turns draft mode off, drops the cookie and goes back to the page', async () => {
    await expect(exit(`?path=${encodeURIComponent('/fr/guides/rouler')}`)).rejects.toThrow(
      'NEXT_REDIRECT /fr/guides/rouler',
    );
    expect(disable).toHaveBeenCalledOnce();
    expect(deleteCookie).toHaveBeenCalledWith('motorent-preview');
  });

  it.each([
    ['//evil.example', 'a protocol-relative url'],
    ['/\\evil.example', 'a backslash url'],
    ['https://evil.example', 'an absolute url'],
    ['/\t/evil.example', 'a tab inside'],
    ['/\n/evil.example', 'a newline inside'],
    ['guides/x', 'a relative path'],
    ['', 'an empty path'],
  ])('exits only to a path of the site: %s (%s) goes to /en', async (path) => {
    await expect(exit(`?path=${encodeURIComponent(path)}`)).rejects.toThrow('NEXT_REDIRECT /en');
    expect(disable).toHaveBeenCalledOnce();
  });

  it('refuses the tab in its percent-encoded form, as a browser sends it', async () => {
    await expect(exit('?path=/%09/evil.example')).rejects.toThrow('NEXT_REDIRECT /en');
  });

  it('goes to /en without a path', async () => {
    await expect(exit('')).rejects.toThrow('NEXT_REDIRECT /en');
  });
});
