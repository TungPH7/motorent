import { LOGO_SIZE, styles } from './og-card.styles';

export interface OgCardProps {
  shopName: string;
  /** The site's host name, as people would type it. */
  host: string;
  /** The logo mark as a data URL (lib/seo/og-assets). */
  logo: string;
  /** A model's name: the card then names the shop small and shows the photo. */
  title?: string;
  photo?: string | null;
}

/**
 * The picture a link to the site shows on social networks, drawn by next/og. It holds the shop's
 * name and the model's (Latin or Vietnamese script, what the brand font covers); the page's own
 * language is in og:title and og:description next to it.
 */
export function OgCard({ shopName, host, logo, title, photo }: OgCardProps) {
  return (
    <div style={styles.card}>
      <div style={styles.text}>
        <div style={styles.brand}>
          <img src={logo} width={LOGO_SIZE} height={LOGO_SIZE} alt="" />
          {title && <div style={styles.shop}>{shopName}</div>}
        </div>
        <div style={title ? styles.title : styles.hero}>{title ?? shopName}</div>
        <div style={styles.host}>{host}</div>
      </div>
      {photo && <img src={photo} style={styles.photo} alt="" />}
      <div style={styles.bar} />
    </div>
  );
}
