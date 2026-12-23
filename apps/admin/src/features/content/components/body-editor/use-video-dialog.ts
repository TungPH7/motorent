import { useState, type KeyboardEvent } from 'react';
import { parseYouTubeId } from '../../model/youtube-id';

export interface VideoChoice {
  videoId: string;
  title: string;
}

/** The link and title typed for a video; a link that is not one video is refused. */
export function useVideoDialog(onApply: (video: VideoChoice) => void) {
  const [link, setLink] = useState('');
  const [title, setTitle] = useState('');
  const [badLink, setBadLink] = useState(false);

  const apply = () => {
    const videoId = parseYouTubeId(link);
    if (videoId === null) {
      setBadLink(true);
      return;
    }
    onApply({ videoId, title: title.trim() });
  };

  return {
    link,
    title,
    badLink,
    changeLink: (value: string) => {
      setLink(value);
      setBadLink(false);
    },
    changeTitle: setTitle,
    apply,
    /** Enter inserts the video; it must not save the article's draft (the form around the editor). */
    onKeyDown: (event: KeyboardEvent<HTMLInputElement>) => {
      if (event.key !== 'Enter') return;
      event.preventDefault();
      apply();
    },
  };
}
