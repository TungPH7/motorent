import { YOUTUBE_VIDEO_ID_PATTERN } from '@motorent/contracts/article-body';

const WATCH_HOSTS = new Set(['youtube.com', 'www.youtube.com', 'm.youtube.com']);
const EMBED_HOSTS = new Set([...WATCH_HOSTS, 'www.youtube-nocookie.com', 'youtube-nocookie.com']);
const SHORT_HOST = 'youtu.be';
/** Paths of the form `/<prefix>/<id>`. */
const ID_PATH_PREFIXES = new Set(['shorts', 'embed']);

function matchId(candidate: string | null | undefined): string | null {
  return candidate !== null && candidate !== undefined && YOUTUBE_VIDEO_ID_PATTERN.test(candidate)
    ? candidate
    : null;
}

/**
 * The id of the YouTube video a pasted link points at, or null when the text is not a link to one
 * video (a playlist, another site, an id of the wrong shape). A bare 11-character id is accepted.
 */
export function parseYouTubeId(text: string): string | null {
  const trimmed = text.trim();
  const bare = matchId(trimmed);
  if (bare !== null) return bare;

  let url: URL;
  try {
    url = new URL(trimmed);
  } catch {
    return null;
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;

  const segments = url.pathname.split('/').filter((part) => part !== '');
  if (url.hostname === SHORT_HOST) return segments.length === 1 ? matchId(segments[0]) : null;
  if (!EMBED_HOSTS.has(url.hostname)) return null;
  if (segments[0] === 'watch' && WATCH_HOSTS.has(url.hostname))
    return matchId(url.searchParams.get('v'));
  const [prefix, id] = segments;
  if (prefix !== undefined && ID_PATH_PREFIXES.has(prefix) && segments.length === 2) {
    return matchId(id);
  }
  return null;
}

/** The only video site an article can embed. */
export const YOUTUBE_PROVIDER = 'youtube';

/** The page of a video on YouTube. */
export function youtubeWatchUrl(videoId: string): string {
  return `https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}`;
}
