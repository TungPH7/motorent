import styles from './shop-wordmark.module.css';

/** The shop's name as its logotype: heavy, spaced, in capitals the stylesheet draws. */
export function ShopWordmark({ name }: { name: string }) {
  return <span className={styles.wordmark}>{name}</span>;
}
