import styles from './paper-type.module.css';
import { Steady } from './steady';
import { giantTitleStyle } from './giant-title-style';

/** The page's heading, set as large as the sheet is wide. The page gives its size and place. */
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
      <Steady words={title} />
    </h1>
  );
}
