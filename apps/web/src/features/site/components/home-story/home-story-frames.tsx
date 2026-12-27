import type { PublicBikeModel, PublicSite } from '@motorent/contracts/public-site';
import type { Locale } from '~/config/i18n';
import { STORY_OBJECTS_URL } from '~/lib/story/story-objects';
import { useRentSteps } from '../rent-steps/use-rent-steps';
import { HomeStoryLoader } from './home-story-loader';

export interface HomeStoryFramesProps {
  site: PublicSite;
  models: readonly PublicBikeModel[];
  locale: Locale;
}

/**
 * The story's words and numbers, worked out on the server: each frame's builder (frames 4–9 add
 * theirs, reading the site, the models and the language) gives its view's props, and the lazy
 * view gets them all.
 */
export function HomeStoryFrames({ site, models, locale }: HomeStoryFramesProps) {
  const steps = useRentSteps(site, models, locale);
  return <HomeStoryLoader spriteUrl={STORY_OBJECTS_URL} steps={steps} />;
}
