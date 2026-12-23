'use client';

import { useEffect, useRef, useState, type MouseEvent } from 'react';

/** A click the browser should handle itself: a new tab or window, a download, a middle click. */
function isModifiedClick(event: MouseEvent): boolean {
  return event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey;
}

/**
 * A video that starts as a link to YouTube and, once the visitor plays it, becomes the player in
 * place (focus moves into it, so a keyboard visitor lands where the video is).
 */
export function useArticleVideo() {
  const [playing, setPlaying] = useState(false);
  const frame = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    if (playing) frame.current?.focus();
  }, [playing]);

  function play(event: MouseEvent<HTMLAnchorElement>) {
    if (isModifiedClick(event)) return;
    event.preventDefault();
    setPlaying(true);
  }

  return { playing, play, frame };
}
