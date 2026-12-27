import type { ChatApp } from '@motorent/contracts/chat';
import styles from './chat-dock.module.css';

/**
 * The round coloured button face of an app, or of the call button. Its 24 × 24 mark is drawn from
 * the site's sprite (`marks`, lib/chat/chat-marks), so the page's HTML and payload carry no drawing.
 */
export function ChatAppMark({ app, marks }: { app: ChatApp | 'CALL'; marks: string }) {
  return (
    <span className={styles.mark} data-app={app}>
      <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <use href={`${marks}#${app}`} />
      </svg>
    </span>
  );
}
