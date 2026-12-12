import type { Contract } from '@motorent/contracts/contracts';
import { useTranslations } from 'use-intl';
import { PhotoButton } from '~/components/ui/photo-button/photo-button';
import { usePhotos } from '~/lib/photos/photos-query';
import styles from './photo-checklist.module.css';

type Rider = Contract['drivers'][number];

/** A rider's licence or IDP, kept with the rider for later rentals; taken when they have one. */
export function DriverLicencePhotos({ rider }: { rider: Rider }) {
  const t = useTranslations();
  const photos = usePhotos('DRIVER', rider.id);
  const count = photos.data?.data.length ?? 0;
  return (
    <li className={styles.row}>
      <div className={styles.rowHead}>
        <span className={styles.kind}>{rider.fullName}</span>
        {count > 0 && (
          <span className={styles.count}>{t('contracts.page.photoCount', { count })}</span>
        )}
      </div>
      <PhotoButton
        kind="DRIVER_LICENSE"
        ownerId={rider.id}
        label={`${t('photos.kinds.DRIVER_LICENSE')} · ${rider.fullName}`}
      />
    </li>
  );
}
