'use client';

import { useLayoutEffect, useRef, useState, type SyntheticEvent } from 'react';
import { questionHref, type QuestionChat } from '~/lib/chat/question-href';
import { useContactTracker } from '~/lib/measurement/contact-tracking-context';

/** What the box of the server's page holds; null where there is no such page yet, or no more. */
function writtenIn(boxId: string): string | null {
  if (typeof document === 'undefined') return null;
  const box = document.getElementById(boxId);
  return box instanceof HTMLTextAreaElement ? box.value : null;
}

/**
 * Opens the chat with the words of the box. The words go into the address only at the click: they are
 * kept nowhere, no link of the page holds them, and the event that counts the click names the app
 * alone. `boxId` is the id of the box.
 */
export function useQuestionForm(chat: QuestionChat, greeting: string, boxId: string) {
  const track = useContactTracker();
  const box = useRef<HTMLTextAreaElement>(null);
  // On a slow line the guest writes before the scripts are there, and React sets the box back to its
  // first words as it takes the page over: what stands there is read before that and put back after.
  const [written] = useState(() => writtenIn(boxId));
  useLayoutEffect(() => {
    if (box.current && written !== null) box.current.value = written;
  }, [written]);
  const send = (event: SyntheticEvent) => {
    event.preventDefault();
    track(chat.app);
    const address = questionHref(chat, greeting, box.current?.value ?? '');
    window.open(address, '_blank', 'noopener,noreferrer');
  };
  return { box, send };
}
