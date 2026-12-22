import { useTranslations } from 'use-intl';

/** Shown while the code of a screen that loads on demand arrives. */
export function RouteLoading() {
  const t = useTranslations('common');
  return <p role="status">{t('loading')}</p>;
}
