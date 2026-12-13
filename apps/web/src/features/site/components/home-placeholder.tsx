import { useTranslations } from 'next-intl';
import page from '~/styles/page.module.css';

/** The home page until plan 3 builds the real one: the title and one line. */
export function HomePlaceholder() {
  const t = useTranslations('home');
  return (
    <main id="main" className={`${page.container} ${page.main}`}>
      <h1 className={page.title}>{t('title')}</h1>
      <p className={page.lead}>{t('lead')}</p>
    </main>
  );
}
