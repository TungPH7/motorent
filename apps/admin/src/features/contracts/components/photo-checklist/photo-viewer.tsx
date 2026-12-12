import type { Photo } from '@motorent/contracts/photos';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'use-intl';
import { Button } from '~/components/ui/button/button';
import { Dialog } from '~/components/ui/dialog/dialog';
import { PHOTOS_QUERY_KEY } from '~/lib/photos/photos-query';
import { photosApi } from '~/lib/photos/photos-api';
import styles from './photo-checklist.module.css';

export interface PhotoViewerProps {
  photo: Photo | null;
  title: string;
  onClose: () => void;
}

/** One photo, opened by a link the api signs for a few minutes (and logs; §6.8). */
export function PhotoViewer({ photo, title, onClose }: PhotoViewerProps) {
  const t = useTranslations('common');
  const view = useQuery({
    queryKey: [...PHOTOS_QUERY_KEY, 'view', photo?.id ?? ''],
    queryFn: () => photosApi.view(photo?.id ?? ''),
    enabled: photo !== null,
    // Each opening asks again: a signed link expires, and each look is logged.
    gcTime: 0,
  });
  return (
    <Dialog open={photo !== null} onClose={onClose} title={title}>
      {view.data ? (
        <img src={view.data.url} alt={title} className={styles.full} />
      ) : (
        <p role="status">{t('loading')}</p>
      )}
      <div className={styles.viewerActions}>
        <Button variant="ghost" onClick={onClose}>
          {t('close')}
        </Button>
      </div>
    </Dialog>
  );
}
