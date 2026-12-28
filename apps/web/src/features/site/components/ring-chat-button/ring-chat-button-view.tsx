'use client';

import { useId } from 'react';
import { ContactLink } from '~/components/contact-link/contact-link';
import { useWechatContact } from '~/components/wechat-dialog/use-wechat-contact';
import { WechatDialog } from '~/components/wechat-dialog/wechat-dialog';
import type { ChatButton, ChatButtons } from '~/lib/chat/chat-buttons';
import styles from './ring-chat-button.module.css';

/** The ring's drawing box, and the circle its letters run on: from the left, over the top. */
const RING_VIEW_BOX = '0 0 156 156';
const RING_PATH = 'M78 78 m-58 0 a58 58 0 1 1 116 0 a58 58 0 1 1 -116 0';
/** The letters fill the circle (2π × 58 ≈ 364), less a little room before the first. */
const RING_TEXT_LENGTH = 360;
const RING_FONT_SIZE = 12;
const RING_LETTER_SPACING = 2;
/** The arrow in the middle: a way out, to the chat app. */
const ARROW_PATH = 'M7 17L17 7M9 7h8v8';

export interface RingChatButtonViewProps {
  button: ChatButton;
  /** "Chat on WhatsApp": the button's name. */
  label: string;
  /** The label in capitals, repeated round the ring (lib/format/ring-text). */
  ringText: string;
  wechat: ChatButtons['wechat'];
  shopName: string;
}

/**
 * A red disc with an arrow, its label turning slowly round the edge (still with reduced motion). A
 * link to the chat app, or for WeChat a button that opens its sheet.
 */
export function RingChatButtonView({
  button,
  label,
  ringText,
  wechat,
  shopName,
}: RingChatButtonViewProps) {
  const ring = useWechatContact(button.app);
  const circleId = useId();
  const face = (
    <>
      <svg className={styles.letters} viewBox={RING_VIEW_BOX} aria-hidden="true" focusable="false">
        <defs>
          <path id={circleId} d={RING_PATH} />
        </defs>
        <text fontSize={RING_FONT_SIZE} letterSpacing={RING_LETTER_SPACING}>
          <textPath href={`#${circleId}`} textLength={RING_TEXT_LENGTH}>
            {ringText}
          </textPath>
        </text>
      </svg>
      <svg className={styles.arrow} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <path d={ARROW_PATH} />
      </svg>
    </>
  );
  if (button.href === null) {
    return (
      <>
        <button type="button" className={styles.ring} aria-label={label} onClick={ring.openWechat}>
          {face}
        </button>
        {wechat && (
          <WechatDialog
            open={ring.wechatOpen}
            onClose={ring.closeWechat}
            id={wechat.id}
            qrUrl={wechat.qrUrl}
            shopName={shopName}
          />
        )}
      </>
    );
  }
  return (
    <ContactLink
      method={button.app}
      href={button.href}
      className={styles.ring}
      aria-label={label}
      target="_blank"
      rel="noopener noreferrer"
    >
      {face}
    </ContactLink>
  );
}
