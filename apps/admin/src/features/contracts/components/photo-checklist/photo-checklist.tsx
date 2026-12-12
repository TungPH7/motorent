import type { Contract } from '@motorent/contracts/contracts';
import { CircleAlert, CloudUpload } from 'lucide-react';
import { useTranslations } from 'use-intl';
import { Badge } from '~/components/ui/badge/badge';
import { Button } from '~/components/ui/button/button';
import { PhotoButton } from '~/components/ui/photo-button/photo-button';
import { DriverLicencePhotos } from './driver-licence-photos';
import styles from './photo-checklist.module.css';
import { PhotoViewer } from './photo-viewer';
import { usePhotoChecklist } from './use-photo-checklist';

/** The photos a contract needs (§6.3.3), one row each: take, see what is in, what is waiting. */
export function PhotoChecklist({ contract }: { contract: Contract }) {
  const t = useTranslations();
  const list = usePhotoChecklist(contract);
  const viewingTitle = list.viewing === null ? '' : t(`photos.kinds.${list.viewing.kind}`);
  return (
    <div className={styles.checklist}>
      <p className={styles.hint}>{t('contracts.page.photosHint')}</p>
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
      <ul aria-label={t('contracts.page.photosCard')} className={styles.rows}>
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
              ownerId={contract.id}
              label={t(`photos.kinds.${row.kind}`)}
            />
          </li>
        ))}
      </ul>
      {contract.drivers.length > 0 && (
        <>
          <h3 className={styles.subtitle}>{t('contracts.page.licencePhotos')}</h3>
          <ul aria-label={t('contracts.page.licencePhotos')} className={styles.rows}>
            {contract.drivers.map((rider) => (
              <DriverLicencePhotos key={rider.id} rider={rider} />
            ))}
          </ul>
        </>
      )}
      <PhotoViewer photo={list.viewing} title={viewingTitle} onClose={list.closeView} />
    </div>
  );
}
