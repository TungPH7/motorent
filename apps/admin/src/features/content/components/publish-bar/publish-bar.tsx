import type { SiteLocale } from '@motorent/contracts/locales';
import { useTranslations } from 'use-intl';
import { Button } from '~/components/ui/button/button';
import { Dialog } from '~/components/ui/dialog/dialog';
import type { TabState } from '../../model/tab-states';
import type { usePublication } from '../../model/use-publication';
import { VersionsDialog } from '../versions-dialog/versions-dialog';
import styles from './publish-bar.module.css';
import { usePublishBar } from './use-publish-bar';

export interface PublishBarProps {
  articleId: string;
  locale: SiteLocale;
  tab: TabState;
  /** The tab has typing the server has not seen. */
  dirty: boolean;
  publication: ReturnType<typeof usePublication>;
  /** Why publishing was refused for the guide's topic, which no tab holds; null otherwise. */
  topicProblem: string | null;
}

/**
 * What can be done with a tab on the web. The owner publishes, takes it down, restores a version
 * and dismisses the "Vietnamese changed" label; a writer only sees who will publish, and the versions.
 */
export function PublishBar({
  articleId,
  locale,
  tab,
  dirty,
  publication,
  topicProblem,
}: PublishBarProps) {
  const t = useTranslations('content.publish');
  const bar = usePublishBar();
  const busy = publication.pending !== null;
  return (
    <div className={styles.bar}>
      {bar.isWriter && <p className={styles.note}>{t('writerNote')}</p>}
      <div className={styles.actions}>
        {bar.isOwner && (tab.status !== 'PUBLISHED' || dirty) && (
          <Button
            variant="accent"
            disabled={busy || (tab.revision === null && !dirty)}
            loading={publication.pending === 'publish'}
            onClick={() => void publication.publish()}
          >
            {t('publish')}
          </Button>
        )}
        {bar.isOwner && tab.live !== null && (
          <Button variant="ghost" disabled={busy} onClick={() => bar.ask('unpublish')}>
            {t('unpublish')}
          </Button>
        )}
        {bar.isOwner && tab.stale && (
          <Button
            variant="ghost"
            disabled={busy}
            loading={publication.pending === 'dismiss'}
            onClick={() => void publication.dismissStale()}
          >
            {t('dismissStale')}
          </Button>
        )}
        {tab.revision !== null && (
          <Button variant="ghost" onClick={() => bar.ask('versions')}>
            {t('versions')}
          </Button>
        )}
      </div>
      {topicProblem !== null && (
        <p role="alert" className={styles.problem}>
          {topicProblem}
        </p>
      )}
      <Dialog
        open={bar.asking === 'unpublish'}
        onClose={bar.close}
        title={t('unpublishDialog.title')}
      >
        <p className={styles.dialogBody}>{t('unpublishDialog.body')}</p>
        <div className={styles.dialogActions}>
          <Button variant="ghost" onClick={bar.close}>
            {t('unpublishDialog.cancel')}
          </Button>
          <Button
            variant="danger"
            loading={publication.pending === 'unpublish'}
            onClick={() => void publication.unpublish().then(bar.close)}
          >
            {t('unpublishDialog.confirm')}
          </Button>
        </div>
      </Dialog>
      <VersionsDialog
        open={bar.asking === 'versions'}
        onClose={bar.close}
        articleId={articleId}
        locale={locale}
        canRestore={bar.isOwner}
        hasTyping={dirty}
        restoring={publication.pending === 'restore'}
        onRestore={publication.restore}
      />
    </div>
  );
}
