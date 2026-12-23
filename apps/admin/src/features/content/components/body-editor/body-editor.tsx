import type { ArticleBody } from '@motorent/contracts/article-body';
import type { SiteLocale } from '@motorent/contracts/locales';
import { EditorContent } from '@tiptap/react';
import { useTranslations } from 'use-intl';
import { ArticlePhotos } from '../article-photos/article-photos';
import { EditorDialog } from '../editor-dialog/editor-dialog';
import { ShopValueDialog } from '../shop-value-dialog/shop-value-dialog';
import { AltFocusContext, ArticleIdContext } from './body-editor-context';
import styles from './body-editor.module.css';
import { EditorToolbar } from './editor-toolbar';
import { LinkDialog } from './link-dialog';
import { MapDialog } from './map-dialog';
import { useBodyEditor } from './use-body-editor';
import { VideoDialog } from './video-dialog';

export interface BodyEditorProps {
  value: ArticleBody;
  onChange: (body: ArticleBody) => void;
  /** Null until the article is saved once: photos need an article to belong to. */
  articleId: string | null;
  locale: SiteLocale;
}

/**
 * The rich-text editor of one language: blocks of text, callouts, the article's photos and numbers
 * from A2. Focus leaving the editor, the photo boxes of its images included (focusout bubbles),
 * sends what was typed. `locale` marks the language of the text (spell checking, hyphenation).
 */
export function BodyEditor({ value, onChange, articleId, locale }: BodyEditorProps) {
  const t = useTranslations('content');
  const body = useBodyEditor({ value, onChange });
  return (
    <ArticleIdContext value={articleId}>
      <AltFocusContext value={body.altFocus}>
        <div className={styles.editor} onBlur={body.flush}>
          <EditorToolbar
            editor={body.editor}
            canAddImage={articleId !== null}
            onLink={() => body.open('link')}
            onImage={() => body.open('photos')}
            onVideo={() => body.open('video')}
            onMap={() => body.open('map')}
            onChatButtons={body.insertChatButtons}
            onShopValue={() => body.open('shopValue')}
          />
          <EditorContent editor={body.editor} className={styles.content} lang={locale} />
          {body.refusal !== null && (
            <p role="alert" className={styles.error}>
              {body.refusal}
            </p>
          )}
          <LinkDialog
            open={body.dialog === 'link'}
            currentHref={body.linkHref}
            onApply={body.applyLink}
            onRemove={body.removeLink}
            onClose={body.close}
          />
          <VideoDialog
            open={body.dialog === 'video'}
            onApply={body.insertVideo}
            onClose={body.close}
          />
          <MapDialog open={body.dialog === 'map'} onApply={body.insertMap} onClose={body.close} />
          <ShopValueDialog
            open={body.dialog === 'shopValue'}
            onPick={body.insertShopValue}
            onClose={body.close}
          />
          <EditorDialog
            open={body.dialog === 'photos'}
            onClose={body.close}
            title={t('editor.photos.title')}
          >
            {articleId !== null && (
              <ArticlePhotos articleId={articleId} onPick={body.insertImage} />
            )}
          </EditorDialog>
        </div>
      </AltFocusContext>
    </ArticleIdContext>
  );
}
