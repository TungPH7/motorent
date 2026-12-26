import type { PhotoKind, PhotoOwnerType } from '@motorent/contracts/photos';
import { Camera } from 'lucide-react';
import { useTranslations } from 'use-intl';
import styles from './photo-button.module.css';
import { usePhotoButton } from './use-photo-button';

export interface PhotoButtonProps {
  kind: PhotoKind;
  /** The occasion the photo is taken at; with `ownerId`, the record it is filed under. */
  ownerType: PhotoOwnerType;
  ownerId: string;
  /** What to photograph, e.g. "Đồng hồ km"; also the input's name for screen readers. */
  label: string;
  /** `camera` opens the back camera on a phone; `file` picks an image already made. */
  source?: 'camera' | 'file';
}

/** Takes a photo (a file picker on a laptop) or picks one, and queues it for its record. */
export function PhotoButton({
  kind,
  ownerType,
  ownerId,
  label,
  source = 'camera',
}: PhotoButtonProps) {
  const t = useTranslations('photos');
  const { busy, ready, onChange } = usePhotoButton(kind, ownerType, ownerId);
  return (
    <label className={styles.button} aria-busy={busy || undefined}>
      <input
        type="file"
        accept="image/*"
        capture={source === 'camera' ? 'environment' : undefined}
        className={styles.input}
        disabled={busy || !ready}
        onChange={onChange}
      />
      <Camera aria-hidden className={styles.icon} />
      <span>{label}</span>
      {busy && (
        <span role="status" className={styles.status}>
          {t('compressing')}
        </span>
      )}
    </label>
  );
}
