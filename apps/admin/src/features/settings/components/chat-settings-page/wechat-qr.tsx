import type { Photo } from '@motorent/contracts/photos';
import { useTranslations } from 'use-intl';
import { PhotoButton } from '~/components/ui/photo-button/photo-button';
import { usePublicPhotoUrl } from '~/lib/photos/use-public-photo-url';
import styles from './chat-settings-page.module.css';
import { useWechatQr } from './use-wechat-qr';

function QrImage({ photo, alt }: { photo: Photo; alt: string }) {
  const url = usePublicPhotoUrl(photo);
  return url === undefined ? (
    <span className={styles.qr} aria-hidden="true" />
  ) : (
    <img src={url} alt={alt} className={styles.qr} loading="lazy" />
  );
}

/** The QR code the site shows when a guest taps WeChat, and how to replace it. */
export function WechatQr() {
  const t = useTranslations('chat');
  const { current, ownerId } = useWechatQr();
  return (
    <div className={styles.qrBlock}>
      <p className={styles.app}>{t('qrTitle')}</p>
      <p className={styles.hint}>{t('qrHint')}</p>
      {current ? (
        <QrImage photo={current} alt={t('qrAlt')} />
      ) : (
        <p className={styles.hint}>{t('qrNone')}</p>
      )}
      <PhotoButton kind="WECHAT_QR" ownerType="SHOP" ownerId={ownerId} label={t('qrAdd')} />
    </div>
  );
}
