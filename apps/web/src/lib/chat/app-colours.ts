import type { ChatApp } from '@motorent/contracts/chat';
import type { CSSProperties } from 'react';

/** An app's colour and the words' colour on it, from its tokens (--color-app-… in tokens.css). */
export function appColours(app: ChatApp): CSSProperties {
  const token = `--color-app-${app.toLowerCase()}`;
  return {
    '--app-color': `var(${token})`,
    '--app-ink': `var(${token}-ink, var(--color-app-ink))`,
  } as CSSProperties;
}
