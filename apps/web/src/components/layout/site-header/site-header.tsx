import Image from 'next/image';
import { useTranslations } from 'next-intl';
import { Link } from '~/i18n/navigation';
import { LOGO_SIZE_PX, LOGO_URL } from '~/lib/site/brand-assets';
import { LanguagePicker } from '../language-picker/language-picker';
import { SiteNav } from '../site-nav/site-nav';
import { ThemeToggle } from '../theme-toggle/theme-toggle';
import styles from './site-header.module.css';

/** The bar on every page: the shop (from A2, §6.9) linking home, the languages, light and dark. */
export function SiteHeader({ shopName, showGuides }: { shopName: string; showGuides: boolean }) {
  const t = useTranslations('site');
  const name = shopName || t('fallbackName');
  return (
    <header className={styles.header}>
      <div className={styles.inner}>
        <Link href="/" className={styles.brand} aria-label={t('homeLink', { shop: name })}>
          <Image
            src={LOGO_URL}
            alt=""
            width={LOGO_SIZE_PX}
            height={LOGO_SIZE_PX}
            unoptimized
            className={styles.logo}
          />
          <span className={styles.name}>{name}</span>
        </Link>
        <SiteNav showGuides={showGuides} />
        <div className={styles.tools}>
          <LanguagePicker />
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
