import {
  NodeViewWrapper,
  Node,
  ReactNodeViewRenderer,
  type ReactNodeViewProps,
} from '@tiptap/react';
import { ARTICLE_VIDEO_TITLE_MAX } from '@motorent/contracts/article-body';
import { useTranslations } from 'use-intl';
import { Button } from '~/components/ui/button/button';
import { YOUTUBE_PROVIDER, youtubeWatchUrl } from '@motorent/contracts/youtube';
import styles from './video-node.module.css';
import { useVideoView } from './use-video-view';

export const VIDEO_NODE_NAME = 'video';

function VideoView({ node, updateAttributes, deleteNode, selected }: ReactNodeViewProps) {
  const t = useTranslations('content.editor.video');
  const videoId = String(node.attrs.videoId);
  const view = useVideoView({ title: String(node.attrs.title), update: updateAttributes });
  return (
    <NodeViewWrapper
      className={styles.video}
      data-selected={selected || undefined}
      contentEditable={false}
    >
      <label className={styles.field}>
        <span className={styles.label}>{t('title')}</span>
        <input
          className={styles.input}
          type="text"
          autoComplete="off"
          maxLength={ARTICLE_VIDEO_TITLE_MAX}
          value={view.title.text}
          onChange={view.title.change}
          onKeyDown={view.keepFormFromSubmitting}
        />
      </label>
      <p className={styles.id}>{videoId}</p>
      <div className={styles.actions}>
        <a
          className={styles.open}
          href={youtubeWatchUrl(videoId)}
          target="_blank"
          rel="noopener noreferrer"
        >
          {t('open')}
        </a>
        <Button variant="ghost" size="sm" onClick={() => deleteNode()}>
          {t('remove')}
        </Button>
      </div>
    </NodeViewWrapper>
  );
}

/**
 * A YouTube video of the article as a block. Only the video id and a title (what a screen reader
 * says about it; each language writes its own) are stored. A2 shows no thumbnail: its policy
 * does not let it load images from YouTube.
 */
export const ArticleVideo = Node.create({
  name: VIDEO_NODE_NAME,
  group: 'block',
  atom: true,
  selectable: true,

  addAttributes() {
    const text = (name: string, attribute: string, fallback: string) => ({
      default: fallback,
      parseHTML: (element: HTMLElement) => element.getAttribute(attribute) ?? fallback,
      renderHTML: (attributes: Record<string, unknown>) => ({
        [attribute]: String(attributes[name]),
      }),
    });
    return {
      provider: text('provider', 'data-provider', YOUTUBE_PROVIDER),
      videoId: text('videoId', 'data-video-id', ''),
      title: text('title', 'data-title', ''),
    };
  },

  parseHTML() {
    return [{ tag: 'div[data-type="video"][data-video-id]' }];
  },

  renderHTML({ HTMLAttributes }) {
    return ['div', { ...HTMLAttributes, 'data-type': VIDEO_NODE_NAME }];
  },

  addNodeView() {
    return ReactNodeViewRenderer(VideoView);
  },
});
