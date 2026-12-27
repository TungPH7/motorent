import type { ReactElement } from 'react';
import { HomeStoryFrames, type HomeStoryFramesProps } from './home-story-frames';

export type HomeStoryProps = HomeStoryFramesProps;

/**
 * The home page's story below the islands (frames 4–9 and the progress road, plan 5c), inside a
 * <Suspense> boundary of its own (app/[locale]/page.tsx), so the reads frames 5 and 9 need never
 * hold the shell back. It renders no story markup on the server: the frames' words and numbers go
 * to the client in the page's payload, and the story mounts there once the reader nears it
 * (home-story-loader).
 */
export function HomeStory({ site, models, locale }: HomeStoryProps): Promise<ReactElement> {
  // A promise from the start: frames 5 and 9 await their reads here (Tasks 5 and 9).
  return Promise.resolve(<HomeStoryFrames site={site} models={models} locale={locale} />);
}
