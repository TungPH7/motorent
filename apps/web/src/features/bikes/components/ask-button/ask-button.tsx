import { useId } from 'react';
import { ContactLink } from '~/components/contact-link/contact-link';
import { useWechatContact } from '~/components/wechat-dialog/use-wechat-contact';
import { WechatDialog } from '~/components/wechat-dialog/wechat-dialog';
import type { StageContact } from '../unit-stage/stage-view';
import styles from './ask-button.module.css';

export interface AskButtonProps {
  /** "Ask for the red Evo". */
  label: string;
  /** Null for WeChat, which has no link: its sheet opens. */
  href: string | null;
  contact: StageContact;
  className: string | undefined;
}

/**
 * The button that asks the shop for the bike in the poster: a chat with the bike in its message, the
 * WeChat sheet, or a phone call. It counts as a contact as the chat dock's buttons do.
 */
export function AskButton({ label, href, contact, className }: AskButtonProps) {
  const { app, mark, note, prefilled, wechat, shopName } = contact;
  const sheet = useWechatContact('WECHAT');
  const noteId = useId();
  const button = { className: styles.button, 'aria-describedby': noteId };
  const face = (
    <>
      <svg viewBox="0 0 24 24" className={styles.mark} aria-hidden="true" focusable="false">
        <use href={mark} />
      </svg>
      <span className={styles.label}>{label}</span>
    </>
  );
  return (
    <div className={className}>
      {href === null ? (
        <button type="button" {...button} onClick={sheet.openWechat}>
          {face}
        </button>
      ) : (
        <ContactLink
          method={app ?? 'call'}
          href={href}
          {...(app !== null && { target: '_blank', rel: 'noopener noreferrer' })}
          {...button}
        >
          {face}
        </ContactLink>
      )}
      <p id={noteId} className={styles.note} data-prefilled={prefilled ? '' : undefined}>
        {note}
      </p>
      {wechat && (
        <WechatDialog
          open={sheet.wechatOpen}
          onClose={sheet.closeWechat}
          id={wechat.id}
          qrUrl={wechat.qrUrl}
          shopName={shopName}
        />
      )}
    </div>
  );
}
