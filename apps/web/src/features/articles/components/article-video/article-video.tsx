'use client';

import type { ArticleVideo as ArticleVideoBlock } from '@motorent/contracts/article-body';
import Image from 'next/image';
import { youtubeEmbedUrl, youtubeThumbnailUrl, youtubeWatchUrl } from '~/lib/articles/youtube';
import styles from './article-video.module.css';
import { useArticleVideo } from './use-article-video';

/** The cover is as wide as the article's photos. */
const COVER_SIZES = '(min-width: 48rem) 42rem, 100vw';

/** What the player may do inside its frame. */
const PLAYER_PERMISSIONS = 'autoplay; encrypted-media; picture-in-picture; fullscreen';

export interface ArticleVideoProps {
  video: ArticleVideoBlock;
  /** The link's accessible name, already translated (the `guides` messages stay on the server). */
  playLabel: string;
  /** The cover is fetched at once (the page's LCP). */
  prioritize: boolean;
}

/**
 * A YouTube video that loads nothing of YouTube's until it is played: a still cover that links to
 * the video, swapped for the privacy-enhanced player on a plain click. The frame keeps its 16:9
 * box either way, so playing never moves the page.
 */
export function ArticleVideo({ video, playLabel, prioritize }: ArticleVideoProps) {
  const { videoId, title } = video.attrs;
  const { playing, play, frame } = useArticleVideo();
  return (
    <figure className={styles.video}>
      <div className={styles.frame}>
        {playing ? (
          <iframe
            ref={frame}
            src={youtubeEmbedUrl(videoId)}
            title={title}
            allow={PLAYER_PERMISSIONS}
            allowFullScreen
            className={styles.player}
          />
        ) : (
          <a
            href={youtubeWatchUrl(videoId)}
            onClick={play}
            aria-label={playLabel}
            className={styles.cover}
          >
            <Image
              src={youtubeThumbnailUrl(videoId)}
              alt=""
              fill
              sizes={COVER_SIZES}
              className={styles.image}
              loading={prioritize ? 'eager' : 'lazy'}
              {...(prioritize && { fetchPriority: 'high' as const })}
            />
            <svg className={styles.play} viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="12" cy="12" r="12" className={styles.disc} />
              <path d="M9.5 7.5v9l7-4.5z" className={styles.glyph} />
            </svg>
          </a>
        )}
      </div>
      {title !== '' && <figcaption>{title}</figcaption>}
    </figure>
  );
}
