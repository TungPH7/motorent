'use client';

import type { ChatApp } from '@motorent/contracts/chat';
import { ContactLink } from '~/components/contact-link/contact-link';
import { useWechatContact } from '~/components/wechat-dialog/use-wechat-contact';
import { WechatDialog } from '~/components/wechat-dialog/wechat-dialog';
import type { ChatButtons } from '~/lib/chat/chat-buttons';
import { writeDays, type DayText } from '~/lib/prices/day-text';
import styles from './sign-message.module.css';

/** The shop's first chat app, its link carrying the days; or its phone when no app is on. */
export type SignContact =
  | {
      kind: 'chat';
      app: ChatApp;
      /** Null for WeChat, which has no link: its sheet opens. */
      href: DayText | null;
      label: DayText;
      wechat: ChatButtons['wechat'];
    }
  | { kind: 'call'; href: string; label: string };

export interface SignMessageProps {
  contact: SignContact;
  days: number;
  /** The address of the chat apps' marks (lib/chat/chat-marks). */
  marks: string;
  shopName: string;
}

/** The dark pill that writes to the shop about the days chosen. */
export function SignMessage({ contact, days, marks, shopName }: SignMessageProps) {
  if (contact.kind === 'call') {
    return (
      <ContactLink method="call" href={contact.href} className={styles.message}>
        <Mark href={`${marks}#CALL`} />
        {contact.label}
      </ContactLink>
    );
  }
  const label = writeDays(contact.label, days);
  if (contact.href === null) {
    return <WechatMessage {...contact} label={label} marks={marks} shopName={shopName} />;
  }
  return (
    <ContactLink
      method={contact.app}
      href={writeDays(contact.href, days)}
      target="_blank"
      rel="noopener noreferrer"
      className={styles.message}
    >
      <Mark href={`${marks}#${contact.app}`} />
      {label}
    </ContactLink>
  );
}

interface WechatMessageProps {
  app: ChatApp;
  label: string;
  wechat: ChatButtons['wechat'];
  marks: string;
  shopName: string;
}

function WechatMessage({ app, label, wechat, marks, shopName }: WechatMessageProps) {
  const sheet = useWechatContact(app);
  return (
    <>
      <button type="button" className={styles.message} onClick={sheet.openWechat}>
        <Mark href={`${marks}#${app}`} />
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

function Mark({ href }: { href: string }) {
  return (
    <svg viewBox="0 0 24 24" className={styles.mark} aria-hidden="true" focusable="false">
      <use href={href} />
    </svg>
  );
}
