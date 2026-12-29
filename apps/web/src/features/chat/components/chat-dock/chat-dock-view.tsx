'use client';

import { useRef } from 'react';
import type { ChatButtons } from '~/lib/chat/chat-buttons';
import { ContactLink } from '~/components/contact-link/contact-link';
import { WechatDialog } from '~/components/wechat-dialog/wechat-dialog';
import { ChatAppMark } from './chat-app-mark';
import { ChatButtonLink } from './chat-button-link';
import styles from './chat-dock.module.css';
import { useChatDock } from './use-chat-dock';

export interface ChatDockViewProps {
  buttons: ChatButtons;
  /** The address of the marks' sprite (lib/chat/chat-marks). */
  marks: string;
  shopName: string;
  /** The id of an element the dock gives way to while it is on screen (the home hero). */
  giveWayTo?: string | undefined;
  /** No button stays over that element on a phone: it has its own (the price sign). */
  leaveNone?: true;
}

/**
 * The round chat buttons at the bottom right (§6.6.4): WhatsApp and the page language's app, a
 * plus that lists the others and the call button, hidden while the guest scrolls down. On the home
 * page it gives way to the hero while that is on screen: hidden on a wide screen, where the hero
 * has its own chat button; on a phone only its first button stands there, larger, unless
 * `leaveNone`.
 */
export function ChatDockView({
  buttons,
  marks,
  shopName,
  giveWayTo,
  leaveNone,
}: ChatDockViewProps) {
  const plusRef = useRef<HTMLButtonElement>(null);
  const dock = useChatDock(buttons, plusRef, giveWayTo);
  const { t } = dock;
  const leavesFirst = giveWayTo !== undefined && !leaveNone;
  const appName = (app: (typeof buttons.main)[number]['app']) => t(`apps.${app}`);
  return (
    <>
      {/* Hidden by CSS only, never inert: a keyboard user tabbing into it brings it back. */}
      <aside
        className={styles.dock}
        aria-label={t('dockLabel')}
        data-hidden={dock.hidden}
        data-open={dock.open}
        data-giving-way={(leavesFirst && dock.givingWay) || undefined}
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
                    marks={marks}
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
                    <ChatAppMark app="CALL" marks={marks} />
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
            marks={marks}
            onWechat={dock.openWechat}
            bubble={leavesFirst && button === buttons.main[0]}
          />
        ))}
        {dock.callAlone && (
          <ContactLink
            method="call"
            href={dock.callAlone}
            className={styles.row}
            aria-label={t('call')}
          >
            <ChatAppMark app="CALL" marks={marks} />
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
