import { useTranslations } from 'use-intl';
import { Button } from '~/components/ui/button/button';
import { useAppUpdate } from '~/lib/app-update/use-app-update';
import styles from './app-update-banner.module.css';

/**
 * "Có bản mới…" with a reload button, once a newer build is deployed. The polite live region stays
 * mounted so screen readers announce the line when it appears; it is not a second role="status".
 */
export function AppUpdateBanner() {
  const t = useTranslations('appUpdate');
  const { updateReady, reload } = useAppUpdate();
  return (
    <div aria-live="polite" className={updateReady ? styles.banner : undefined}>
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
