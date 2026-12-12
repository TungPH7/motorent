import { CircleAlert, CloudUpload } from 'lucide-react';
import { useTranslations } from 'use-intl';
import { Badge } from '~/components/ui/badge/badge';
import { Button } from '~/components/ui/button/button';
import { PhotoButton } from '~/components/ui/photo-button/photo-button';
import styles from './photo-checklist.module.css';
import { PhotoViewer } from './photo-viewer';
import { usePhotoChecklist, type PhotoChecklistOwner } from './use-photo-checklist';

export interface PhotoChecklistProps extends PhotoChecklistOwner {
  /** Names the list; the occasion's name when left out. */
  title?: string;
}

/**
 * The photos of one occasion (§6.3.3), one row per kind: take, see what is in, what is waiting.
 * The handover, the return, both sides of a swap and an extension each have their own.
 */
export function PhotoChecklist({ title, ...owner }: PhotoChecklistProps) {
  const t = useTranslations();
  const list = usePhotoChecklist(owner);
  const viewingTitle = list.viewing === null ? '' : t(`photos.kinds.${list.viewing.kind}`);
  return (
    <div className={styles.checklist}>
      {owner.ownerType === 'CONTRACT' && (
        <p className={styles.hint}>{t('contracts.page.photosHint')}</p>
      )}
      {list.waiting > 0 && (
        <p role="status" className={styles.waiting}>
          <CloudUpload aria-hidden="true" className={styles.icon} />
          {list.isSending
            ? t('contracts.page.sending')
            : t('contracts.page.waiting', { count: list.waiting })}
          {!list.isSending && (
            <Button variant="ghost" size="sm" onClick={list.sendNow}>
              {t('contracts.page.sendNow')}
            </Button>
          )}
        </p>
      )}
      <ul aria-label={title ?? t(`photos.owners.${owner.ownerType}`)} className={styles.rows}>
        {list.rows.map((row) => (
          <li key={row.kind} className={styles.row}>
            <div className={styles.rowHead}>
              <span className={styles.kind}>{t(`photos.kinds.${row.kind}`)}</span>
              {row.missing ? (
                <Badge tone="bad">{t('contracts.page.photoMissing')}</Badge>
              ) : (
                <span className={styles.count}>
                  {t('contracts.page.photoCount', { count: row.photos.length })}
                </span>
              )}
              {row.pending > 0 && (
                <Badge tone="info">
                  {t('contracts.page.pendingCount', { count: row.pending })}
                </Badge>
              )}
            </div>
            {row.photos.length > 0 && (
              <div className={styles.thumbs}>
                {row.photos.map((photo, index) => (
                  <Button key={photo.id} variant="ghost" size="sm" onClick={() => list.view(photo)}>
                    {t('photos.open', { n: index + 1 })}
                  </Button>
                ))}
              </div>
            )}
            {row.failed.map((photo) => (
              <p key={photo.clientId} role="alert" className={styles.failed}>
                <CircleAlert aria-hidden="true" className={styles.icon} />
                {t('contracts.page.failed', { reason: photo.reason })}
                <Button variant="ghost" size="sm" onClick={() => list.discard(photo.clientId)}>
                  {t('contracts.page.discard')}
                </Button>
              </p>
            ))}
            <PhotoButton
              kind={row.kind}
              ownerType={owner.ownerType}
              ownerId={owner.ownerId}
              label={t(`photos.kinds.${row.kind}`)}
            />
          </li>
        ))}
      </ul>
      <PhotoViewer photo={list.viewing} title={viewingTitle} onClose={list.closeView} />
    </div>
  );
}
