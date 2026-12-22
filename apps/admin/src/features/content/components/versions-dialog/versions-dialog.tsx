import { useTranslations } from 'use-intl';
import { Button } from '~/components/ui/button/button';
import { Dialog } from '~/components/ui/dialog/dialog';
import styles from './versions-dialog.module.css';
import { useVersionsDialog, type VersionsDialogArgs } from './use-versions-dialog';

export interface VersionsDialogProps extends Omit<VersionsDialogArgs, 'open' | 'onClose'> {
  open: boolean;
  onClose: () => void;
  /** Only the owner restores; a writer reads. */
  canRestore: boolean;
  /** The tab has typing that a restore would replace. */
  hasTyping: boolean;
  restoring: boolean;
}

/** "Phiên bản": every publish of a tab, newest first, with the one on the web marked. */
export function VersionsDialog({ canRestore, hasTyping, restoring, ...args }: VersionsDialogProps) {
  const t = useTranslations('content.versions');
  const dialog = useVersionsDialog(args);
  const { query } = dialog;
  return (
    <Dialog open={args.open} onClose={dialog.close} title={t('title')}>
      {dialog.confirming === null ? (
        <>
          {query.isPending && <p className={styles.note}>{t('loading')}</p>}
          {query.isError && <p role="alert">{t('loadError')}</p>}
          {query.data?.length === 0 && <p className={styles.note}>{t('empty')}</p>}
          <ul className={styles.list}>
            {query.data?.map((version) => (
              <li key={version.number} className={styles.item}>
                <div className={styles.head}>
                  <span className={styles.number}>{t('number', { number: version.number })}</span>
                  {version.live && <span className={styles.live}>{t('live')}</span>}
                </div>
                {version.title !== '' && <p className={styles.title}>{version.title}</p>}
                <p className={styles.note}>
                  {t('publishedBy', {
                    time: dialog.publishedAt(version.publishedAt),
                    name: version.publishedBy.displayName,
                  })}
                </p>
                {canRestore && (
                  <Button variant="ghost" size="sm" onClick={() => dialog.ask(version.number)}>
                    {t('restore')}
                  </Button>
                )}
              </li>
            ))}
          </ul>
          <div className={styles.actions}>
            <Button variant="ghost" onClick={dialog.close}>
              {t('close')}
            </Button>
          </div>
        </>
      ) : (
        <>
          <p className={styles.note}>
            {hasTyping
              ? t('confirmBodyTyping', { number: dialog.confirming })
              : t('confirmBody', { number: dialog.confirming })}
          </p>
          <div className={styles.actions}>
            <Button variant="ghost" onClick={dialog.stopAsking}>
              {t('back')}
            </Button>
            <Button variant="danger" loading={restoring} onClick={() => void dialog.confirm()}>
              {t('confirmRestore')}
            </Button>
          </div>
        </>
      )}
    </Dialog>
  );
}
