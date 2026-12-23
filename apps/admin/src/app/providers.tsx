import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';
import { ActiveTheme } from '~/app/active-theme/active-theme';
import { ToastProvider } from '~/components/ui/toast/toast-provider';
import { IntlProvider } from '~/i18n/intl-provider';
import { queryRetryDelay, shouldRetryQuery } from '~/lib/http/query-retry';

/** App-wide providers: messages, server state, toasts; and the holiday theme on <html>. */
export function Providers({ children }: { children: ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            retry: shouldRetryQuery,
            retryDelay: queryRetryDelay,
            refetchOnWindowFocus: false,
          },
        },
      }),
  );
  return (
    <IntlProvider>
      <QueryClientProvider client={queryClient}>
        <ActiveTheme />
        <ToastProvider>{children}</ToastProvider>
      </QueryClientProvider>
    </IntlProvider>
  );
}
