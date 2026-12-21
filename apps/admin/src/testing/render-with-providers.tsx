import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, type RenderResult } from '@testing-library/react';
import type { ReactElement } from 'react';
import { RouterProvider, createMemoryRouter } from 'react-router';
import { IntlProvider } from '~/i18n/intl-provider';
import { ToastProvider } from '~/components/ui/toast/toast-provider';

/**
 * Renders with the app's providers: Vietnamese messages, a fresh query client, and a memory router
 * of the same kind as the app's (a data router, which `useBlocker` needs). `ui` answers every path.
 */
export function renderWithProviders(
  ui: ReactElement,
  { route = '/' }: { route?: string } = {},
): RenderResult {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  const router = createMemoryRouter([{ path: '*', element: ui }], { initialEntries: [route] });
  return render(
    <IntlProvider>
      <QueryClientProvider client={queryClient}>
        <ToastProvider>
          <RouterProvider router={router} />
        </ToastProvider>
      </QueryClientProvider>
    </IntlProvider>,
  );
}
