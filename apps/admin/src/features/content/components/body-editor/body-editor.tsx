import type { ArticleBody } from '@motorent/contracts/article-body';
import type { SiteLocale } from '@motorent/contracts/locales';
import { useTranslations } from 'use-intl';
import styles from './body-editor.module.css';
import { useBodyEditor } from './use-body-editor';

export interface BodyEditorProps {
  value: ArticleBody;
  onChange: (body: ArticleBody) => void;
  /** Null until the article is saved once: photos need an article to belong to. */
  articleId: string | null;
  locale: SiteLocale;
}

/**
 * Stands in for the rich-text editor: the body as JSON in a text box. The props are the editor's
 * final ones, so swapping the implementation does not touch the form around it.
 */
export function BodyEditor({ value, onChange }: BodyEditorProps) {
  const t = useTranslations('content.fields');
  const { text, valid, change } = useBodyEditor(value, onChange);
  return (
    <div className={styles.editor}>
      <textarea
        aria-label={t('body')}
        aria-invalid={!valid}
        className={styles.control}
        rows={12}
        spellCheck={false}
        value={text}
        onChange={change}
      />
      <p className={valid ? styles.hint : styles.error}>
        {valid ? t('bodyHint') : t('bodyInvalid')}
      </p>
    </div>
  );
}
