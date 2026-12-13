'use client';

import { useTranslations } from 'next-intl';
import page from '~/styles/page.module.css';

/** A page that failed to render: say so in the page's language and offer to try again. */
export function ErrorView({ onRetry }: { onRetry: () => void }) {
  const t = useTranslations('error');
  return (
    <main id="main" className={`${page.container} ${page.main}`}>
      <h1 className={page.title}>{t('title')}</h1>
      <p className={page.lead}>{t('body')}</p>
      <button type="button" className={page.action} onClick={onRetry}>
        {t('retry')}
      </button>
    </main>
  );
}
