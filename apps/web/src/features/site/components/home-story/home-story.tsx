import type { PublicArticleEntry } from '@motorent/contracts/public-articles';
import type { ReactElement } from 'react';
import { getGuideEntries } from '~/lib/api/articles-data';
import { homeFaqItems } from '~/lib/articles/home-faq';
import { HomeStoryFrames, type HomeStoryFramesProps } from './home-story-frames';

export type HomeStoryProps = Omit<HomeStoryFramesProps, 'guides' | 'faq'>;

const GUIDES_UNREADABLE = 'Home story: the guide list could not be read';

/**
 * The guide list for frame 5, or none when it cannot be read: the story goes on without it. One
 * warning with a fixed message (the error's own may name the api's address).
 */
async function readGuides(): Promise<readonly PublicArticleEntry[]> {
  try {
    return await getGuideEntries();
  } catch {
    console.warn(GUIDES_UNREADABLE);
    return [];
  }
}

/**
 * The home page's story below the islands (frames 4–9 and the progress road, plan 5c), inside a
 * <Suspense> boundary of its own (app/[locale]/page.tsx), so the reads frames 5 and 9 need never
 * hold the shell back, and never throw into it: a read that fails hides its frame. It renders no
 * story markup on the server: the frames' words and numbers go to the client in the page's
 * payload, and the story mounts there once the reader nears it (home-story-loader).
 */
export async function HomeStory({ site, models, locale }: HomeStoryProps): Promise<ReactElement> {
  const [guides, faq] = await Promise.all([readGuides(), homeFaqItems(locale)]);
  return <HomeStoryFrames site={site} models={models} guides={guides} faq={faq} locale={locale} />;
}
