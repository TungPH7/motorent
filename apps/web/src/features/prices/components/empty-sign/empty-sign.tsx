import { SignBox, SignCap, SignFoot, SignSky } from '../sign-frame/sign-frame';
import { SignMessage } from '../sign-message/sign-message';
import type { PriceSignProps } from '../price-sign/price-sign';
import { PRICE_SIGN_ID } from '../price-sign/price-sign-id';
import frame from '../price-sign/price-sign.module.css';
import { PRICE_DAYS_START } from '~/lib/prices/price-days';
import styles from './empty-sign.module.css';

export interface EmptySignProps extends Omit<PriceSignProps, 'view' | 'bike'> {
  text: string;
}

/** The sign with no bike to price: it says so, and the guest writes to the shop. */
export function EmptySign({ title, text, contact, marks, shopName, capLines }: EmptySignProps) {
  return (
    <section id={PRICE_SIGN_ID} className={frame.panel}>
      <div className={frame.scene}>
        <SignSky />
        <h1 className={frame.title}>{title}</h1>
        {contact && (
          <div className={frame.message}>
            <SignMessage
              contact={contact}
              days={PRICE_DAYS_START}
              marks={marks}
              shopName={shopName}
            />
          </div>
        )}
        <div className={frame.sign}>
          <div className={frame.body}>
            <SignBox />
            <SignCap shopName={shopName} lines={capLines} />
            <p className={styles.text}>{text}</p>
          </div>
          <SignFoot />
        </div>
      </div>
    </section>
  );
}
