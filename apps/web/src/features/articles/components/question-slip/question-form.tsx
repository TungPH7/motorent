'use client';

import { useId } from 'react';
import { ContactLink } from '~/components/contact-link/contact-link';
import { useWechatContact } from '~/components/wechat-dialog/use-wechat-contact';
import { WechatDialog } from '~/components/wechat-dialog/wechat-dialog';
import { appColours } from '~/lib/chat/app-colours';
import type { QuestionContact } from '~/lib/chat/question-contact';
import type { QuestionChat } from '~/lib/chat/question-href';
import styles from './question-slip.module.css';
import { useQuestionForm } from './use-question-form';

export interface QuestionWords {
  label: string;
  /** What the box starts with: "Hi Motorent, ". */
  greeting: string;
  /** The button's words, which name the app. */
  send: string;
  /** The shop's WeChat ID in words, where the question goes to WeChat. */
  wechatId: string | null;
}

export interface QuestionFormProps {
  contact: QuestionContact;
  shopName: string;
  /** The app's mark (lib/chat/chat-marks). */
  mark: string;
  words: QuestionWords;
}

const NEW_TAB = { target: '_blank', rel: 'noopener noreferrer' };

/**
 * The way to the shop's chat: a box for the question where the app takes a message with its address,
 * the app's button alone where it does not.
 */
export function QuestionForm({ contact, shopName, mark, words }: QuestionFormProps) {
  const { app, href, textHref, formAction, wechat } = contact;
  const look = { className: styles.send, style: appColours(app) };
  const label = (
    <>
      <svg viewBox="0 0 24 24" className={styles.mark} aria-hidden="true" focusable="false">
        <use href={mark} />
      </svg>
      {words.send}
    </>
  );
  if (href === null) {
    return (
      wechat && (
        <WechatButton
          look={look}
          label={label}
          wechat={wechat}
          wechatId={words.wechatId}
          shopName={shopName}
        />
      )
    );
  }
  if (textHref === null) {
    return (
      <ContactLink method={app} href={href} {...NEW_TAB} {...look}>
        {label}
      </ContactLink>
    );
  }
  return (
    <WrittenQuestion
      chat={{ app, href, textHref }}
      formAction={formAction}
      words={words}
      look={look}
      label={label}
    />
  );
}

interface ButtonProps {
  look: { className: string | undefined; style: React.CSSProperties };
  label: React.ReactNode;
}

interface WrittenQuestionProps extends ButtonProps {
  chat: QuestionChat;
  formAction: string | null;
  words: QuestionWords;
}

/**
 * Without JavaScript the form itself opens WhatsApp with the words, as its field `text`. Another app
 * reads them from elsewhere in its address: its button is then a plain link to the chat, and there is
 * no box whose words would be lost.
 */
function WrittenQuestion({ chat, formAction, words, look, label }: WrittenQuestionProps) {
  const id = useId();
  const { box, send } = useQuestionForm(chat, words.greeting, id);
  const form =
    formAction === null ? {} : { action: formAction, method: 'get', ...NEW_TAB, onSubmit: send };
  return (
    <form {...form}>
      <div data-needs-script={formAction === null ? '' : undefined}>
        <label htmlFor={id} className={styles.label}>
          {words.label}
        </label>
        <textarea
          ref={box}
          id={id}
          name="text"
          rows={3}
          defaultValue={words.greeting}
          className={styles.box}
        />
      </div>
      {formAction === null ? (
        <a href={chat.href} {...NEW_TAB} {...look} onClick={send}>
          {label}
        </a>
      ) : (
        <button type="submit" {...look}>
          {label}
        </button>
      )}
    </form>
  );
}

interface WechatButtonProps extends ButtonProps {
  wechat: NonNullable<QuestionContact['wechat']>;
  wechatId: string | null;
  shopName: string;
}

/** The button opens a sheet, which takes a script: without one the shop's ID stands there as text. */
function WechatButton({ look, label, wechat, wechatId, shopName }: WechatButtonProps) {
  const sheet = useWechatContact('WECHAT');
  return (
    <div>
      <button type="button" {...look} onClick={sheet.openWechat} data-needs-script="">
        {label}
      </button>
      <p data-without-script="">{wechatId}</p>
      <WechatDialog
        open={sheet.wechatOpen}
        onClose={sheet.closeWechat}
        id={wechat.id}
        qrUrl={wechat.qrUrl}
        shopName={shopName}
      />
    </div>
  );
}
