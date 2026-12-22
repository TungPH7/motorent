import { useTranslations } from 'next-intl';
import styles from './preview-banner.module.css';

export interface PreviewBannerProps {
  /** The page being previewed, with its language prefix: where leaving the preview returns to. */
  path: string;
}

/** The bar over a draft: says so, and leaves the preview (draft mode off) back to the same page. */
export function PreviewBanner({ path }: PreviewBannerProps) {
  const t = useTranslations('preview');
  return (
    <div role="status" className={styles.banner}>
      <span className={styles.label}>{t('banner')}</span>
      {/* A route handler, not a page: a plain link, with no language prefix added. */}
      <a className={styles.exit} href={`/api/preview/exit?path=${encodeURIComponent(path)}`}>
        {t('exit')}
      </a>
    </div>
  );
}
