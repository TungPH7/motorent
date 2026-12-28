'use client';

import { useContactTracker } from '~/lib/measurement/contact-tracking-context';
import type { ChatButton } from '~/lib/chat/chat-buttons';
import { ContactLink } from '~/components/contact-link/contact-link';
import { ChatAppMark } from './chat-app-mark';
import styles from './chat-dock.module.css';

interface ChatButtonLinkProps {
  button: ChatButton;
  label: string;
  /** In the list, the app's name shows beside its mark; up front only the mark shows. */
  showLabel: boolean;
  /** The address of the marks' sprite (lib/chat/chat-marks). */
  marks: string;
  onWechat: () => void;
  /** The dock's first button on the home page: it shows a speech bubble over the hero on a phone. */
  bubble?: boolean;
}

/** One app: a link that opens the chat, or for WeChat a button that opens its sheet. */
export function ChatButtonLink({
  button,
  label,
  showLabel,
  marks,
  onWechat,
  bubble = false,
}: ChatButtonLinkProps) {
  const track = useContactTracker();
  const face = (
    <>
      {showLabel && (
        <span className={styles.label} aria-hidden="true">
          {label}
        </span>
      )}
      <ChatAppMark app={button.app} marks={marks} bubble={bubble} />
    </>
  );
  if (button.href === null) {
    return (
      <button
        type="button"
        className={styles.row}
        aria-label={label}
        onClick={() => {
          track(button.app);
          onWechat();
        }}
      >
        {face}
      </button>
    );
  }
  return (
    <ContactLink
      method={button.app}
      href={button.href}
      className={styles.row}
      aria-label={label}
      target="_blank"
      rel="noopener noreferrer"
    >
      {face}
    </ContactLink>
  );
}
