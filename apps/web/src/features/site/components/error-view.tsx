'use client';

import { useTranslations } from 'next-intl';

/** A page that failed to render: say so in the page's language and offer to try again. */
export function ErrorView({ onRetry }: { onRetry: () => void }) {
  const t = useTranslations('error');
  return (
    <main>
      <h1>{t('title')}</h1>
      <p>{t('body')}</p>
      <button type="button" onClick={onRetry}>
        {t('retry')}
      </button>
    </main>
  );
}
