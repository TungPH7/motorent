import { useTranslations } from 'next-intl';

/** The home page until plan 3 builds the real one: the title and one line. */
export function HomePlaceholder() {
  const t = useTranslations('home');
  return (
    <main>
      <h1>{t('title')}</h1>
      <p>{t('lead')}</p>
    </main>
  );
}
