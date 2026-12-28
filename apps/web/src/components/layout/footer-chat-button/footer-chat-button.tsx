'use client';

import { ContactLink } from '~/components/contact-link/contact-link';
import { useWechatContact } from '~/components/wechat-dialog/use-wechat-contact';
import { WechatDialog } from '~/components/wechat-dialog/wechat-dialog';
import { appColours } from '~/lib/chat/app-colours';
import type { ChatButton, ChatButtons } from '~/lib/chat/chat-buttons';
import styles from './footer-chat-button.module.css';

export interface FooterChatButtonProps {
  button: ChatButton;
  /** "Chat on WhatsApp". */
  label: string;
  wechat: ChatButtons['wechat'];
  shopName: string;
}

/**
 * The footer's pill in the chat app's own colour: a link to the app, or for WeChat, which has no
 * link, a button that opens its sheet.
 */
export function FooterChatButton({ button, label, wechat, shopName }: FooterChatButtonProps) {
  const sheet = useWechatContact(button.app);
  const pill = {
    className: styles.pill,
    style: appColours(button.app),
    'data-app': button.app,
  };
  if (button.href === null) {
    return (
      <>
        <button type="button" {...pill} onClick={sheet.openWechat}>
          {label}
        </button>
        {wechat && (
          <WechatDialog
            open={sheet.wechatOpen}
            onClose={sheet.closeWechat}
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
      target="_blank"
      rel="noopener noreferrer"
      {...pill}
    >
      {label}
    </ContactLink>
  );
}
