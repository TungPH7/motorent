import { useTranslations } from 'next-intl';
import { Link } from '~/i18n/navigation';
import page from '~/styles/page.module.css';

/** The 404 page in the page's language, with a way home. */
export function NotFoundView() {
  const t = useTranslations('notFound');
  return (
    <main id="main" className={`${page.container} ${page.main}`}>
      <h1 className={page.title}>{t('title')}</h1>
      <p className={page.lead}>{t('body')}</p>
      <Link href="/" className={page.action}>
        {t('back')}
      </Link>
    </main>
  );
}
