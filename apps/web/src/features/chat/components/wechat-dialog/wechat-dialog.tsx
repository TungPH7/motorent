'use client';

import Image from 'next/image';
import { useTranslations } from 'next-intl';
import { useId } from 'react';
import { useWechatDialog } from './use-wechat-dialog';
import styles from './wechat-dialog.module.css';

/** The QR image's box, in CSS pixels (the token --size-qr). */
const QR_SIZE_PX = 192;

export interface WechatDialogProps {
  open: boolean;
  onClose: () => void;
  id: string;
  qrUrl: string | null;
  shopName: string;
}

/** WeChat has no chat link: its sheet shows the shop's id and, when set in A2, its QR code. */
export function WechatDialog({ open, onClose, id, qrUrl, shopName }: WechatDialogProps) {
  const t = useTranslations('chat');
  const ref = useWechatDialog(open);
  const titleId = useId();
  return (
    <dialog ref={ref} className={styles.sheet} aria-labelledby={titleId} onClose={onClose}>
      <h2 id={titleId} className={styles.title}>
        {t('wechatTitle')}
      </h2>
      {qrUrl && (
        <Image
          src={qrUrl}
          alt={t('wechatQrAlt', { shop: shopName })}
          width={QR_SIZE_PX}
          height={QR_SIZE_PX}
          unoptimized
          className={styles.qr}
        />
      )}
      <p className={styles.id}>{t('wechatId', { id })}</p>
      <button type="button" className={styles.close} onClick={onClose}>
        {t('close')}
      </button>
    </dialog>
  );
}
