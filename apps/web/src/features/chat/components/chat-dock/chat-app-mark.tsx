import type { ChatApp } from '@motorent/contracts/chat';
import { CHAT_APP_ICON_PATHS, PHONE_ICON_PATH } from '~/lib/chat/app-icons';
import styles from './chat-dock.module.css';

/** The round coloured button face of an app, or of the call button. */
export function ChatAppMark({ app }: { app: ChatApp | 'CALL' }) {
  return (
    <span className={styles.mark} data-app={app}>
      <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <path d={app === 'CALL' ? PHONE_ICON_PATH : CHAT_APP_ICON_PATHS[app]} />
      </svg>
    </span>
  );
}
