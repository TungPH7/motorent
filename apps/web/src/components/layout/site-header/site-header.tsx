import { useTranslations } from 'next-intl';
import type { CSSProperties } from 'react';
import { Link } from '~/i18n/navigation';
import { LanguagePicker } from '../language-picker/language-picker';
import { SiteNav } from '../site-nav/site-nav';
import { ShopWordmark } from '../shop-wordmark/shop-wordmark';
import { wordmarkUnits } from '../shop-wordmark/wordmark-units';
import styles from './site-header.module.css';

export interface SiteHeaderProps {
  /** The shop's short name (from A2, §6.9). */
  shopName: string;
  /** This language has a guide. */
  showGuides: boolean;
  /** The questions page is live in this language. */
  showFaq: boolean;
}

/**
 * The top of every page: the page links in a pill, the shop's name linking home in a notch, and
 * "EN · Language" in a pill, which also holds the light or dark switch. On a phone the two pills
 * become one round menu button. It scrolls away with the page. On the home page the hero's stage
 * lies under it, and the notch, in the page's own colour, cuts into the stage.
 */
export function SiteHeader({ shopName, showGuides, showFaq }: SiteHeaderProps) {
  const t = useTranslations('site');
  const name = shopName || t('fallbackName');
  const fit = { '--wordmark-units': wordmarkUnits(name) } as CSSProperties;
  const pages = { showGuides, showFaq };
  return (
    <header className={styles.header}>
      <div className={styles.pages}>
        <SiteNav placement="pill" {...pages} />
      </div>
      <div className={styles.notch} style={fit}>
        <Link href="/" className={styles.home} aria-label={t('homeLink', { shop: name })}>
          <ShopWordmark name={name} />
        </Link>
      </div>
      <div className={styles.tools}>
        <LanguagePicker placement="header" pages={<SiteNav placement="menu" {...pages} />} />
      </div>
    </header>
  );
}
