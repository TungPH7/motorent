import { useTranslations } from 'next-intl';
import { Link } from '~/i18n/navigation';

/** The 404 page in the page's language, with a way home. */
export function NotFoundView() {
  const t = useTranslations('notFound');
  return (
    <main>
      <h1>{t('title')}</h1>
      <p>{t('body')}</p>
      <Link href="/">{t('back')}</Link>
    </main>
  );
}
