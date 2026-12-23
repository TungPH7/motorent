/** The privacy-enhanced YouTube embed host: sets no cookie until the visitor plays. */
export const YOUTUBE_EMBED_ORIGIN = 'https://www.youtube-nocookie.com';

const YOUTUBE_WATCH_ORIGIN = 'https://www.youtube.com';
const YOUTUBE_THUMBNAIL_ORIGIN = 'https://i.ytimg.com';

/** The player shown in place of the cover once the visitor asks for it, so it starts at once. */
export function youtubeEmbedUrl(videoId: string): string {
  return `${YOUTUBE_EMBED_ORIGIN}/embed/${videoId}?autoplay=1`;
}

/** The video's own page: where the cover link leads without JavaScript. */
export function youtubeWatchUrl(videoId: string): string {
  return `${YOUTUBE_WATCH_ORIGIN}/watch?v=${videoId}`;
}

/** The cover shown before play (a still, so the page loads no player and no cookie). */
export function youtubeThumbnailUrl(videoId: string): string {
  return `${YOUTUBE_THUMBNAIL_ORIGIN}/vi/${videoId}/hqdefault.jpg`;
}
