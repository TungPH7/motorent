import { render, waitFor } from '@testing-library/react';
import { HttpResponse, http } from 'msw';
import { afterEach, describe, expect, it } from 'vitest';
import { Providers } from '~/app/providers';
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
});
