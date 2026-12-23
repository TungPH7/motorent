import { useSyncedText } from './use-synced-text';
import { preventEnterSubmit } from './prevent-enter-submit';

export interface VideoViewArgs {
  title: string;
  update: (attributes: { title: string }) => void;
}

/** What a video block shows: its title box, kept in step with the node. */
export function useVideoView({ title, update }: VideoViewArgs) {
  return {
    title: useSyncedText(title, (text) => update({ title: text })),
    keepFormFromSubmitting: preventEnterSubmit,
  };
}
