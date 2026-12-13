import { useTranslations } from 'use-intl';
import { Button } from '~/components/ui/button/button';
import { useAppUpdate } from '~/lib/app-update/use-app-update';
import styles from './app-update-banner.module.css';

/** "Có bản mới…" with a reload button, once a newer build is deployed. */
export function AppUpdateBanner() {
  const t = useTranslations('appUpdate');
  const { updateReady, reload } = useAppUpdate();
  return (
    <div role="status" className={updateReady ? styles.banner : undefined}>
      {updateReady && (
        <>
          <p className={styles.text}>{t('ready')}</p>
          <Button variant="accent" type="button" onClick={reload}>
            {t('reload')}
          </Button>
        </>
      )}
    </div>
  );
}
