import { ARTICLE_LINK_MAX, ARTICLE_VIDEO_TITLE_MAX } from '@motorent/contracts/article-body';
import { useTranslations } from 'use-intl';
import { Button } from '~/components/ui/button/button';
import { TextField } from '~/components/ui/text-field/text-field';
import { EditorDialog } from '../editor-dialog/editor-dialog';
import { useVideoDialog, type VideoChoice } from './use-video-dialog';
import styles from './video-dialog.module.css';

export interface VideoDialogProps {
  open: boolean;
  onApply: (video: VideoChoice) => void;
  onClose: () => void;
}

function VideoForm({ onApply, onClose }: Omit<VideoDialogProps, 'open'>) {
  const t = useTranslations('content.editor.video');
  const tCommon = useTranslations('common');
  const dialog = useVideoDialog(onApply);
  return (
    <div className={styles.form}>
      <TextField
        label={t('link')}
        error={dialog.badLink ? t('badLink') : undefined}
        type="text"
        inputMode="url"
        autoComplete="off"
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        maxLength={ARTICLE_LINK_MAX}
        value={dialog.link}
        onChange={(event) => dialog.changeLink(event.target.value)}
        onKeyDown={dialog.onKeyDown}
      />
      <TextField
        label={t('title')}
        type="text"
        autoComplete="off"
        maxLength={ARTICLE_VIDEO_TITLE_MAX}
        value={dialog.title}
        onChange={(event) => dialog.changeTitle(event.target.value)}
        onKeyDown={dialog.onKeyDown}
      />
      <div className={styles.actions}>
        <Button variant="ghost" onClick={onClose}>
          {tCommon('cancel')}
        </Button>
        <Button variant="accent" onClick={dialog.apply}>
          {t('insert')}
        </Button>
      </div>
    </div>
  );
}

/** Asks for the link of a YouTube video, and a title for it. */
export function VideoDialog({ open, ...form }: VideoDialogProps) {
  const t = useTranslations('content.editor.toolbar');
  return (
    <EditorDialog open={open} onClose={form.onClose} title={t('video')}>
      <VideoForm {...form} />
    </EditorDialog>
  );
}
