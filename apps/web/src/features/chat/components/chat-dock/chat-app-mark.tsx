import type { ChatApp } from '@motorent/contracts/chat';
import styles from './chat-dock.module.css';

/**
 * The round coloured button face of an app, or of the call button. Its 24 × 24 mark is drawn from
 * the site's sprite (`marks`, lib/chat/chat-marks), so the page's HTML and payload carry no drawing.
 * With `bubble` it carries the speech bubble too, which the dock shows in its place on a phone while
 * the home hero is on screen.
 */
export function ChatAppMark({
  app,
  marks,
  bubble = false,
}: {
  app: ChatApp | 'CALL';
  marks: string;
  bubble?: boolean;
}) {
  return (
    <span className={styles.mark} data-app={app}>
      <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <use href={`${marks}#${app}`} />
      </svg>
      {bubble && (
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" className={styles.bubble}>
          <use href={`${marks}#BUBBLE`} />
        </svg>
      )}
    </span>
  );
}
