import { useTranslations } from 'use-intl';
import { Button } from '~/components/ui/button/button';
import { PageHeader } from '~/components/ui/page-header/page-header';
import { useSettingsPage } from '../settings-page/use-settings-page';
import { MeasurementForm } from './measurement-form';
import styles from './measurement-page.module.css';

/** ADM-SET07: the GA4, Google Ads and Naver ids (owner only). */
export function MeasurementPage() {
  const t = useTranslations();
  const { settings, isLoading, errorText, retry } = useSettingsPage();
  return (
    <section className={styles.page}>
      <PageHeader
        title={t('measurement.title')}
        subtitle={t('measurement.subtitle')}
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
      {settings && <MeasurementForm settings={settings} />}
    </section>
  );
}
