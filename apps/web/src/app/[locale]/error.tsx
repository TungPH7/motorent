'use client';

import { ErrorView } from '~/features/site/components/error-view';

/** A page that failed to render, inside the layout: the guest can try again. */
export default function PageError({ reset }: { error: Error; reset: () => void }) {
  return <ErrorView onRetry={reset} />;
}
