'use client';

import { useRef, type SyntheticEvent } from 'react';
import { questionHref, type QuestionChat } from '~/lib/chat/question-href';
import { useContactTracker } from '~/lib/measurement/contact-tracking-context';

/**
 * Opens the chat with the words of the box. The words go into the address only at the click: they are
 * kept nowhere, no link of the page holds them, and the event that counts the click names the app
 * alone.
 */
export function useQuestionForm(chat: QuestionChat, greeting: string) {
  const track = useContactTracker();
  const box = useRef<HTMLTextAreaElement>(null);
  const send = (event: SyntheticEvent) => {
    event.preventDefault();
    track(chat.app);
    const address = questionHref(chat, greeting, box.current?.value ?? '');
    window.open(address, '_blank', 'noopener,noreferrer');
  };
  return { box, send };
}
