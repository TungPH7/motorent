import type { ChatApp } from '@motorent/contracts/chat';
import styles from './chat-dock.module.css';

/** The round coloured button face of an app, or of the call button; `path` is its 24 × 24 mark. */
export function ChatAppMark({ app, path }: { app: ChatApp | 'CALL'; path: string }) {
  return (
    <span className={styles.mark} data-app={app}>
      <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <path d={path} />
      </svg>
    </span>
  );
}
