import { useTranslations } from 'use-intl';
import { Button } from '~/components/ui/button/button';
import { Dialog } from '~/components/ui/dialog/dialog';
import styles from './logout-dialog.module.css';

export interface LogoutDialogProps {
  open: boolean;
  count: number;
  onStay: () => void;
  onLeave: () => void;
}

/** "Còn N ảnh chưa gửi": stay and let them go out, or sign out and leave them on the phone. */
export function LogoutDialog({ open, count, onStay, onLeave }: LogoutDialogProps) {
  const t = useTranslations('auth.logoutPending');
  return (
    <Dialog open={open} onClose={onStay} title={t('title', { count })}>
      <p className={styles.body}>{t('body')}</p>
      <div className={styles.actions}>
        <Button variant="ghost" type="button" onClick={onStay}>
          {t('stay')}
        </Button>
        <Button variant="danger" type="button" onClick={onLeave}>
          {t('leave')}
        </Button>
      </div>
    </Dialog>
  );
}
