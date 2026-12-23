import type { KeyboardEvent } from 'react';
import { useSyncedText } from './use-synced-text';

export interface VideoViewArgs {
  title: string;
  update: (attributes: { title: string }) => void;
}

/** What a video block shows: its title box, kept in step with the node. */
export function useVideoView({ title, update }: VideoViewArgs) {
  return {
    title: useSyncedText(title, (text) => update({ title: text })),
    /** Enter in the box must not save the draft: the editor sits inside the article's form. */
    keepFormFromSubmitting: (event: KeyboardEvent<HTMLInputElement>) => {
      if (event.key === 'Enter') event.preventDefault();
    },
  };
}
