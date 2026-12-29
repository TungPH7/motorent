import type { PublicArticleEntry } from '@motorent/contracts/public-articles';
import { newestFirst } from './front-page';

/** How many guides the foot of a guide leads on to. */
const RELATED_GUIDES = 2;

/**
 * The guides to read after one, in its language: those of its topic, the newest first, then the
 * newest of the others while there is room. None when it is the language's only guide.
 */
export function relatedGuides(
  entries: readonly PublicArticleEntry[],
  guide: Pick<PublicArticleEntry, 'id' | 'locale' | 'topic'>,
): PublicArticleEntry[] {
  const others = newestFirst(
    entries.filter(
      (entry) => entry.kind === 'GUIDE' && entry.locale === guide.locale && entry.id !== guide.id,
    ),
  );
  const sameTopic = (entry: PublicArticleEntry) =>
    guide.topic !== null && entry.topic === guide.topic;
  return [...others.filter(sameTopic), ...others.filter((entry) => !sameTopic(entry))].slice(
    0,
    RELATED_GUIDES,
  );
}
