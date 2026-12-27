'use client';

import { RentSteps } from '../rent-steps/rent-steps';
import type { RentStepsProps } from '../rent-steps/use-rent-steps-view';
import { ScrollRoad } from '../scroll-road/scroll-road';
import styles from './home-story.module.css';
import tokens from './story-tokens.module.css';

export interface HomeStoryViewProps {
  /** The address of the story's sprite (lib/story/story-objects), with its version. */
  spriteUrl: string;
  /** Frame 4, from one message to the open road. */
  steps: RentStepsProps;
}

/**
 * The home story as the guest sees it: frames 4 to 9 in order, then the progress road. Loaded
 * lazily (home-story-loader): this module and the CSS Modules it imports, the story's tokens
 * among them, form one chunk whose stylesheet arrives when the story mounts on the client (after
 * load, near the viewport), never in the page's head. Every word and number comes worked out
 * from the server, as props.
 */
export function HomeStoryView({ spriteUrl, steps }: HomeStoryViewProps) {
  return (
    <div className={`${tokens.tokens} ${styles.story}`} data-story="">
      <RentSteps {...steps} spriteUrl={spriteUrl} />
      <ScrollRoad spriteUrl={spriteUrl} />
    </div>
  );
}
