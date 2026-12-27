import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { HttpResponse, http } from 'msw';
import { createElement, type ReactNode } from 'react';
import { describe, expect, it } from 'vitest';
import { ToastProvider } from '~/components/ui/toast/toast-provider';
import { IntlProvider } from '~/i18n/intl-provider';
import { apiUrl, ownerUser, photoFixture, signedInAs } from '~/testing/msw/handlers';
import { mswServer } from '~/testing/msw/server';
import { useBikeModelPhotos } from './use-bike-model-photos';

function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return createElement(
    IntlProvider,
    null,
    createElement(QueryClientProvider, { client }, createElement(ToastProvider, null, children)),
  );
}

describe('useBikeModelPhotos', () => {
  it('keeps island photos out of the grid, so one is never the cover', async () => {
    const owned = { ownerType: 'BIKE_MODEL', ownerId: 'model-1' } as const;
    mswServer.use(
      signedInAs(ownerUser),
      http.get(apiUrl('/photos'), () =>
        HttpResponse.json({
          data: [
            photoFixture({ ...owned, id: 'island-1', kind: 'BIKE_ISLAND' }),
            photoFixture({ ...owned, id: 'photo-1', kind: 'BIKE_MODEL' }),
          ],
        }),
      ),
    );
    const { result } = renderHook(() => useBikeModelPhotos('model-1'), { wrapper });
    await waitFor(() => expect(result.current.photos).not.toHaveLength(0));
    expect(result.current.photos.map((photo) => photo.id)).toEqual(['photo-1']);
    expect(result.current.coverId).toBe('photo-1');
  });
});
