import type { Photo } from '@motorent/contracts/photos';
import { useTranslations } from 'use-intl';
import { Button } from '~/components/ui/button/button';
import { Dialog } from '~/components/ui/dialog/dialog';
import styles from './living-photo-preview.module.css';
import { useLivingPhotoPreview } from './use-living-photo-preview';

export interface LivingPhotoPreviewProps {
  photo: Photo;
  alt: string;
  onClose: () => void;
}

/** "Xem thử": the model photo's living photo, before customers see it on the site. */
export function LivingPhotoPreview({ photo, alt, onClose }: LivingPhotoPreviewProps) {
  const t = useTranslations('fleet.livingPhoto');
  const tc = useTranslations('common');
  const { frameRef, canvasRef, ...preview } = useLivingPhotoPreview(photo);
  return (
    <Dialog open onClose={onClose} title={t('previewTitle')} wide>
      <div
        ref={frameRef}
        className={styles.frame}
        style={preview.frameStyle}
        data-living={preview.living ? 'on' : undefined}
      >
        {preview.photoUrl !== null && (
          <img
            src={preview.photoUrl}
            alt={alt}
            className={styles.still}
            style={preview.stillStyle}
          />
        )}
        <canvas ref={canvasRef} className={styles.canvas} aria-hidden="true" />
      </div>
      {preview.error !== null ? (
        <p role="alert" className={styles.error}>
          {preview.error}
        </p>
      ) : (
        <p role="status" className={styles.note}>
          {preview.note}
        </p>
      )}
      <div className={styles.actions}>
        <Button variant="ghost" onClick={onClose}>
          {tc('close')}
        </Button>
      </div>
    </Dialog>
  );
}
