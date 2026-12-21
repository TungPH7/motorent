import { ARTICLE_LINK_MAX } from '@motorent/contracts/article-body';
import { useTranslations } from 'use-intl';
import { Button } from '~/components/ui/button/button';
import { TextField } from '~/components/ui/text-field/text-field';
import { EditorDialog } from '../editor-dialog/editor-dialog';
import styles from './link-dialog.module.css';
import { useLinkDialog } from './use-link-dialog';

export interface LinkDialogProps {
  open: boolean;
  /** The link the cursor is in, or '' for a new one. */
  currentHref: string;
  onApply: (href: string) => void;
  onRemove: () => void;
  onClose: () => void;
}

function LinkForm({ currentHref, onApply, onRemove, onClose }: Omit<LinkDialogProps, 'open'>) {
  const t = useTranslations('content.editor.link');
  const tCommon = useTranslations('common');
  const dialog = useLinkDialog(currentHref, onApply);
  const isNew = currentHref === '';
  return (
    <div className={styles.form}>
      <TextField
        label={t('url')}
        hint={t('hint')}
        error={dialog.error ?? undefined}
        type="text"
        inputMode="url"
        autoComplete="off"
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        maxLength={ARTICLE_LINK_MAX}
        value={dialog.href}
        onChange={(event) => dialog.change(event.target.value)}
        onKeyDown={dialog.onKeyDown}
      />
      <div className={styles.actions}>
        {!isNew && (
          <Button variant="danger" onClick={onRemove}>
            {t('remove')}
          </Button>
        )}
        <Button variant="ghost" onClick={onClose}>
          {tCommon('cancel')}
        </Button>
        <Button variant="accent" onClick={dialog.apply}>
          {isNew ? t('insert') : t('update')}
        </Button>
      </div>
    </div>
  );
}

/** Asks for the address of a link; the same rule as the api decides what is allowed. */
export function LinkDialog({ open, ...form }: LinkDialogProps) {
  const t = useTranslations('content.editor.link');
  return (
    <EditorDialog open={open} onClose={form.onClose} title={t('title')}>
      <LinkForm {...form} />
    </EditorDialog>
  );
}
