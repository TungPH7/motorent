import { HttpResponse, http } from 'msw';
import { describe, expect, it, vi } from 'vitest';
import { apiUrl } from '~/testing/msw/public-api';
import { server } from '~/testing/msw/server';
import Page, { generateMetadata } from './page';

vi.mock('next-intl/server', async () =>
  (await import('~/testing/intl-server-mock')).intlServerMock(),
);
const params = { params: Promise.resolve({ locale: 'en' }) };

describe('guide list page, api down and the list never read', () => {
  it('shows the error page, not a 404', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    server.use(http.get(apiUrl('/articles'), () => HttpResponse.error()));
    await expect(Page(params)).rejects.toThrow(/never read/);
    await expect(generateMetadata(params)).rejects.toThrow(/never read/);
  });
});
