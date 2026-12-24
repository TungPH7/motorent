import { useTranslations } from 'use-intl';
import { Button } from '~/components/ui/button/button';
import { PageHeader } from '~/components/ui/page-header/page-header';
import { ThemesForm } from './themes-form';
import styles from './themes-page.module.css';
import { useThemesPage } from './use-themes-page';

/** ADM-SET06: which holiday themes are on and when they run (owner only). */
export function ThemesPage() {
  const t = useTranslations();
  const { settings, isLoading, errorText, retry, today, cards, overlaps } = useThemesPage();
  return (
    <section className={styles.page}>
      <PageHeader
        title={t('themes.title')}
        subtitle={t('themes.subtitle')}
        back={{ to: '/settings', label: t('settings.back') }}
      />
      {isLoading && <p role="status">{t('common.loading')}</p>}
      {errorText !== null && (
        <div role="alert" className={styles.error}>
          <p>{errorText}</p>
          <Button variant="ghost" size="sm" onClick={retry}>
            {t('common.retry')}
          </Button>
        </div>
      )}
      {overlaps.map((warning) => (
        <p key={warning} role="status" className={styles.warning}>
          {warning}
        </p>
      ))}
      {settings && <ThemesForm settings={settings} today={today} cards={cards} />}
    </section>
  );
}
