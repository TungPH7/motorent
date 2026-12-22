import { useTranslations } from 'use-intl';
import { Button } from '~/components/ui/button/button';
import { Dialog } from '~/components/ui/dialog/dialog';
import styles from './leave-dialog.module.css';

export interface LeaveDialogProps {
  open: boolean;
  onStay: () => void;
  onLeave: () => void;
}

/** "Bỏ các thay đổi chưa lưu?": stay and keep typing, or leave and lose it. */
export function LeaveDialog({ open, onStay, onLeave }: LeaveDialogProps) {
  const t = useTranslations('content.leave');
  return (
    <Dialog open={open} onClose={onStay} title={t('title')}>
      <p className={styles.body}>{t('body')}</p>
      <div className={styles.actions}>
        <Button variant="ghost" onClick={onStay}>
          {t('stay')}
        </Button>
        <Button variant="danger" onClick={onLeave}>
          {t('confirm')}
        </Button>
      </div>
    </Dialog>
  );
}
