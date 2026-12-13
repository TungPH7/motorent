'use client';

import type { PublicSite } from '@motorent/contracts/public-site';
import { useRef } from 'react';
import { WechatDialog } from '../wechat-dialog/wechat-dialog';
import { ChatAppMark } from './chat-app-mark';
import { ChatButtonLink } from './chat-button-link';
import styles from './chat-dock.module.css';
import { useChatDock } from './use-chat-dock';

/**
 * The round chat buttons at the bottom right (§6.6.4): WhatsApp and the page language's app, a
 * plus that lists the others and the call button, hidden while the guest scrolls down.
 */
export function ChatDock({ site, shopName }: { site: PublicSite; shopName: string }) {
  const plusRef = useRef<HTMLButtonElement>(null);
  const dock = useChatDock(site, plusRef);
  const { t, buttons } = dock;
  if (dock.isEmpty) return null;
  const appName = (app: (typeof buttons.main)[number]['app']) => t(`apps.${app}`);
  return (
    <aside
      className={styles.dock}
      aria-label={t('dockLabel')}
      data-hidden={dock.hidden}
      data-open={dock.open}
      inert={dock.hidden}
      onKeyDown={dock.onKeyDown}
    >
      {dock.showPlus && (
        <>
          <ul role="list" id={dock.listId} className={styles.more} inert={!dock.open}>
            {buttons.more.map((button) => (
              <li key={button.app}>
                <ChatButtonLink
                  button={button}
                  label={appName(button.app)}
                  showLabel
                  onWechat={dock.openWechat}
                />
              </li>
            ))}
            {buttons.call && (
              <li>
                <a href={buttons.call} className={styles.row} aria-label={t('call')}>
                  <span className={styles.label} aria-hidden="true">
                    {t('call')}
                  </span>
                  <ChatAppMark app="CALL" />
                </a>
              </li>
            )}
          </ul>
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
        </>
      )}
      {/* WhatsApp sits lowest, nearest the thumb. */}
      {[...buttons.main].reverse().map((button) => (
        <ChatButtonLink
          key={button.app}
          button={button}
          label={appName(button.app)}
          showLabel={false}
          onWechat={dock.openWechat}
        />
      ))}
      {dock.callAlone && (
        <a href={dock.callAlone} className={styles.row} aria-label={t('call')}>
          <ChatAppMark app="CALL" />
        </a>
      )}
      {buttons.wechat && (
        <WechatDialog
          open={dock.wechatOpen}
          onClose={dock.closeWechat}
          id={buttons.wechat.id}
          qrUrl={buttons.wechat.qrUrl}
          shopName={shopName}
        />
      )}
    </aside>
  );
}
