import { render, waitFor } from '@testing-library/react';
import { HttpResponse, http } from 'msw';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Providers } from '~/app/providers';
import { ACTIVE_THEME_STORAGE_KEY, PUBLIC_SITE_REFETCH_INTERVAL_MS } from '~/config/app-config';
import { apiUrl, publicSiteFixture } from '~/testing/msw/handlers';
import { mswServer } from '~/testing/msw/server';

function servePublicSite(activeTheme: 'MID_AUTUMN' | 'TET' | null) {
  mswServer.use(
    http.get(apiUrl('/public/site'), () =>
      HttpResponse.json({ ...publicSiteFixture, activeTheme }),
    ),
  );
}

describe('ActiveTheme', () => {
  afterEach(() => {
    document.documentElement.removeAttribute('data-theme');
    localStorage.removeItem(ACTIVE_THEME_STORAGE_KEY);
    vi.useRealTimers();
  });

  it('sets data-theme on <html> from the running holiday theme, with no one signed in', async () => {
    servePublicSite('MID_AUTUMN');
    render(<Providers>{null}</Providers>);
    await waitFor(() => {
      expect(document.documentElement.dataset.theme).toBe('mid-autumn');
    });
  });

  it('leaves the attribute off when no theme runs', async () => {
    servePublicSite(null);
    document.documentElement.dataset.theme = 'tet';
    render(<Providers>{null}</Providers>);
    await waitFor(() => {
      expect(document.documentElement).not.toHaveAttribute('data-theme');
    });
  });

  it('takes the attribute off when the screen goes away', async () => {
    servePublicSite('TET');
    const { unmount } = render(<Providers>{null}</Providers>);
    await waitFor(() => {
      expect(document.documentElement.dataset.theme).toBe('tet');
    });
    unmount();
    expect(document.documentElement).not.toHaveAttribute('data-theme');
  });

  it('remembers the running theme for the next load, and forgets it when none runs', async () => {
    servePublicSite('TET');
    const first = render(<Providers>{null}</Providers>);
    await waitFor(() => {
      expect(localStorage.getItem(ACTIVE_THEME_STORAGE_KEY)).toBe('tet');
    });
    first.unmount();
    servePublicSite(null);
    render(<Providers>{null}</Providers>);
    await waitFor(() => {
      expect(localStorage.getItem(ACTIVE_THEME_STORAGE_KEY)).toBeNull();
    });
  });

  it('keeps the theme painted before React until the api answers', async () => {
    let answer: (() => void) | undefined;
    const answered = new Promise<void>((resolve) => {
      answer = resolve;
    });
    mswServer.use(
      http.get(apiUrl('/public/site'), async () => {
        await answered;
        return HttpResponse.json({ ...publicSiteFixture, activeTheme: null });
      }),
    );
    document.documentElement.dataset.theme = 'tet';
    render(<Providers>{null}</Providers>);
    expect(document.documentElement.dataset.theme).toBe('tet');
    answer?.();
    await waitFor(() => {
      expect(document.documentElement).not.toHaveAttribute('data-theme');
    });
  });

  it('asks again every ten minutes, so a tab left open follows the date', async () => {
    let asked = 0;
    mswServer.use(
      http.get(apiUrl('/public/site'), () => {
        asked += 1;
        return HttpResponse.json({
          ...publicSiteFixture,
          activeTheme: asked > 1 ? 'CHRISTMAS' : null,
        });
      }),
    );
    vi.useFakeTimers({ shouldAdvanceTime: true });
    render(<Providers>{null}</Providers>);
    await vi.waitFor(() => {
      expect(asked).toBe(1);
    });
    await vi.advanceTimersByTimeAsync(PUBLIC_SITE_REFETCH_INTERVAL_MS);
    await vi.waitFor(() => {
      expect(document.documentElement.dataset.theme).toBe('christmas');
    });
    expect(asked).toBe(2);
  });
});
