import styles from './paper-type.module.css';
import { giantTitleStyle } from './giant-title-style';

/**
 * The page's heading, set as large as the sheet is wide. The page gives its size and place. Its size
 * and its column grow together, on phones and on wide sheets, so it breaks at the same words on each.
 */
export function GiantTitle({
  title,
  className,
}: {
  title: string;
  className?: string | undefined;
}) {
  return (
    <h1
      className={`${styles.headline} ${styles.giant} ${className ?? ''}`}
      style={giantTitleStyle(title)}
    >
      {title}
    </h1>
  );
}
