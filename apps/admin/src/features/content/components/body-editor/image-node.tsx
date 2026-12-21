import {
  NodeViewWrapper,
  Node,
  ReactNodeViewRenderer,
  type ReactNodeViewProps,
} from '@tiptap/react';
import { ARTICLE_IMAGE_ALT_MAX, ARTICLE_IMAGE_CAPTION_MAX } from '@motorent/contracts/article-body';
import { useRef } from 'react';
import { useTranslations } from 'use-intl';
import { Button } from '~/components/ui/button/button';
import { ArticlePhotoImage } from '../article-photos/article-photo-image';
import styles from './image-node.module.css';
import { useImageView } from './use-image-view';

export const IMAGE_NODE_NAME = 'image';

function ImageView({ node, updateAttributes, deleteNode, selected }: ReactNodeViewProps) {
  const t = useTranslations('content.editor.image');
  const altRef = useRef<HTMLInputElement>(null);
  const view = useImageView({
    altRef,
    photoId: String(node.attrs.photoId),
    alt: String(node.attrs.alt),
    caption: String(node.attrs.caption),
    update: updateAttributes,
  });
  return (
    <NodeViewWrapper
      className={styles.image}
      data-selected={selected || undefined}
      contentEditable={false}
    >
      <div className={styles.picture}>
        {view.photo.kind === 'ready' ? (
          <ArticlePhotoImage
            photo={view.photo.photo}
            alt={view.alt.text === '' ? t('unnamed') : view.alt.text}
            className={styles.photo}
            placeholderClassName={styles.placeholder}
          />
        ) : (
          <p className={styles.placeholder}>{t(view.photo.kind)}</p>
        )}
      </div>
      <label className={styles.field}>
        <span className={styles.label}>{t('alt')}</span>
        <input
          ref={altRef}
          className={styles.input}
          type="text"
          autoComplete="off"
          maxLength={ARTICLE_IMAGE_ALT_MAX}
          value={view.alt.text}
          onChange={view.alt.change}
          onKeyDown={view.keepFormFromSubmitting}
        />
      </label>
      <label className={styles.field}>
        <span className={styles.label}>{t('caption')}</span>
        <input
          className={styles.input}
          type="text"
          autoComplete="off"
          maxLength={ARTICLE_IMAGE_CAPTION_MAX}
          value={view.caption.text}
          onChange={view.caption.change}
          onKeyDown={view.keepFormFromSubmitting}
        />
      </label>
      <Button variant="ghost" size="sm" className={styles.remove} onClick={() => deleteNode()}>
        {t('remove')}
      </Button>
    </NodeViewWrapper>
  );
}

/**
 * A photo of the article as a block: the picture, and its alt and caption right under it (each
 * language writes its own). The photo is shared by the six languages, so only its id is stored.
 */
export const ArticleImage = Node.create({
  name: IMAGE_NODE_NAME,
  group: 'block',
  atom: true,
  selectable: true,

  addAttributes() {
    const text = (name: string, attribute: string) => ({
      default: '',
      parseHTML: (element: HTMLElement) => element.getAttribute(attribute) ?? '',
      renderHTML: (attributes: Record<string, unknown>) => ({
        [attribute]: String(attributes[name]),
      }),
    });
    return {
      photoId: text('photoId', 'data-photo-id'),
      alt: text('alt', 'data-alt'),
      caption: text('caption', 'data-caption'),
    };
  },

  parseHTML() {
    // Only an image of this editor, with a photo: a pasted <img> is not a photo of the article.
    return [{ tag: 'figure[data-type="image"][data-photo-id]' }];
  },

  renderHTML({ HTMLAttributes }) {
    return ['figure', { ...HTMLAttributes, 'data-type': IMAGE_NODE_NAME }];
  },

  addNodeView() {
    return ReactNodeViewRenderer(ImageView);
  },
});
