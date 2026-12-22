import type { Photo } from '@motorent/contracts/photos';
import { useTranslations } from 'use-intl';
import { Button } from '~/components/ui/button/button';
import { PhotoButton } from '~/components/ui/photo-button/photo-button';
import { ArticlePhotoImage } from './article-photo-image';
import styles from './article-photos.module.css';
import { useArticlePhotosGrid } from './use-article-photos-grid';

export interface ArticlePhotosProps {
  articleId: string;
  /** The photo to put in the text. */
  onPick: (photo: Photo) => void;
}

/**
 * The photos of one article, shared by its six languages: pick one to put in the text, or add one
 * (it waits in the phone's queue until it is sent, like every photo of the shop).
 */
export function ArticlePhotos({ articleId, onPick }: ArticlePhotosProps) {
  const t = useTranslations('content.editor.photos');
  const grid = useArticlePhotosGrid(articleId);
  return (
    <div className={styles.photos}>
      <p className={styles.hint}>{t('hint')}</p>
      {grid.loadError !== null && (
        <p role="alert" className={styles.error}>
          {t('loadError')}
        </p>
      )}
      {!grid.isLoading && grid.loadError === null && grid.photos.length === 0 && (
        <p className={styles.hint}>{t('empty')}</p>
      )}
      <ul aria-label={t('title')} className={styles.grid}>
        {grid.photos.map((photo, index) => (
          <li key={photo.id} className={styles.item}>
            <ArticlePhotoImage
              photo={photo}
              alt={t('photoAlt', { n: index + 1 })}
              className={styles.image}
              placeholderClassName={styles.placeholder}
            />
            <Button variant="ghost" size="sm" onClick={() => onPick(photo)}>
              {t('pick', { n: index + 1 })}
            </Button>
          </li>
        ))}
      </ul>
      {grid.waiting > 0 && (
        <p role="status" className={styles.hint}>
          {t('waiting', { count: grid.waiting })}
        </p>
      )}
      {grid.failed > 0 && <p className={styles.error}>{t('failed', { count: grid.failed })}</p>}
      <PhotoButton kind="ARTICLE_IMAGE" ownerType="ARTICLE" ownerId={articleId} label={t('add')} />
    </div>
  );
}
