'use client';

import { useRef } from 'react';
import type { ChatIconPaths } from '~/lib/chat/app-icons';
import type { ChatButtons } from '~/lib/chat/chat-buttons';
import { ContactLink } from '~/components/contact-link/contact-link';
import { WechatDialog } from '~/components/wechat-dialog/wechat-dialog';
import { ChatAppMark } from './chat-app-mark';
import { ChatButtonLink } from './chat-button-link';
import styles from './chat-dock.module.css';
import { useChatDock } from './use-chat-dock';

export interface ChatDockViewProps {
  buttons: ChatButtons;
  icons: ChatIconPaths;
  shopName: string;
  /** The id of an element the dock gives way to while it is on screen (the home hero). */
  giveWayTo?: string | undefined;
}

/**
 * The round chat buttons at the bottom right (§6.6.4): WhatsApp and the page language's app, a
 * plus that lists the others and the call button, hidden while the guest scrolls down, and on the
 * home page while the hero, with its own chat button, is on screen.
 */
export function ChatDockView({ buttons, icons, shopName, giveWayTo }: ChatDockViewProps) {
  const plusRef = useRef<HTMLButtonElement>(null);
  const dock = useChatDock(buttons, plusRef, giveWayTo);
  const { t } = dock;
  const appName = (app: (typeof buttons.main)[number]['app']) => t(`apps.${app}`);
  return (
    <>
      {/* Hidden by CSS only, never inert: a keyboard user tabbing into it brings it back. */}
      <aside
        className={styles.dock}
        aria-label={t('dockLabel')}
        data-hidden={dock.hidden}
        data-open={dock.open}
      >
        {dock.showPlus && (
          <>
            <button
              ref={plusRef}
              type="button"
              className={styles.plus}
              aria-label={t('more')}
              aria-expanded={dock.open}
              aria-controls={dock.listId}
              onClick={dock.toggle}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                <path d="M12 5v14M5 12h14" />
              </svg>
            </button>
            {/* After the plus in the Tab order; drawn above it (CSS order). */}
            <ul role="list" id={dock.listId} className={styles.more} inert={!dock.open}>
              {buttons.more.map((button) => (
                <li key={button.app}>
                  <ChatButtonLink
                    button={button}
                    label={appName(button.app)}
                    showLabel
                    icon={icons[button.app] ?? ''}
                    onWechat={dock.openWechat}
                  />
                </li>
              ))}
              {buttons.call && (
                <li>
                  <ContactLink
                    method="call"
                    href={buttons.call}
                    className={styles.row}
                    aria-label={t('call')}
                  >
                    <span className={styles.label} aria-hidden="true">
                      {t('call')}
                    </span>
                    <ChatAppMark app="CALL" path={icons.CALL} />
                  </ContactLink>
                </li>
              )}
            </ul>
          </>
        )}
        {/* WhatsApp sits lowest, nearest the thumb. */}
        {[...buttons.main].reverse().map((button) => (
          <ChatButtonLink
            key={button.app}
            button={button}
            label={appName(button.app)}
            showLabel={false}
            icon={icons[button.app] ?? ''}
            onWechat={dock.openWechat}
          />
        ))}
        {dock.callAlone && (
          <ContactLink
            method="call"
            href={dock.callAlone}
            className={styles.row}
            aria-label={t('call')}
          >
            <ChatAppMark app="CALL" path={icons.CALL} />
          </ContactLink>
        )}
      </aside>
      {/* Outside the dock: its hiding on scroll must never take the sheet's taps away. */}
      {buttons.wechat && (
        <WechatDialog
          open={dock.wechatOpen}
          onClose={dock.closeWechat}
          id={buttons.wechat.id}
          qrUrl={buttons.wechat.qrUrl}
          shopName={shopName}
        />
      )}
    </>
  );
}
