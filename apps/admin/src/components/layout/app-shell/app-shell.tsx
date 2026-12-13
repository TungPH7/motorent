import logoUrl from '@motorent/brand/logo/logo-mark.svg';
import type { SessionUser } from '@motorent/contracts/auth';
import { Ellipsis, LogOut } from 'lucide-react';
import type { ReactNode } from 'react';
import { NavLink } from 'react-router';
import { useTranslations } from 'use-intl';
import { AppUpdateBanner } from '~/components/layout/app-update-banner/app-update-banner';
import { IconButton } from '~/components/ui/button/icon-button';
import { usePhotoQueueRunner } from '~/lib/photos/use-photo-queue-runner';
import { ColorModeToggle } from '~/lib/theme/color-mode-toggle';
import styles from './app-shell.module.css';
import { useAppShell } from './use-app-shell';
import { useMoreMenu } from './use-more-menu';

export interface AppShellProps {
  user: SessionUser;
  onLogout: () => void;
  children: ReactNode;
}

/**
 * Frame of every signed-in screen: top bar (logo, light/dark, user, sign out) and the navigation —
 * a vertical dock on wide screens, a bottom bar at 760px and below (Vitrea's breakpoint). The bar
 * keeps four screens; the others open from its "more" button.
 */
export function AppShell({ user, onLogout, children }: AppShellProps) {
  const t = useTranslations();
  const { navItems, moreItems } = useAppShell(user.role);
  const { open, menuId, buttonRef, areaRef, toggle, close } = useMoreMenu();
  // Photos taken on any screen keep sending while A2 is open.
  usePhotoQueueRunner(user.id);
  const linkClass = ({ isActive }: { isActive: boolean }) =>
    [styles.dockLink, isActive ? styles.active : ''].filter(Boolean).join(' ');
  return (
    <div className={styles.shell}>
      <a href="#main" className={styles.skip}>
        {t('shell.skipToContent')}
      </a>
      <header className={styles.top}>
        <div className={styles.brand}>
          <img src={logoUrl} alt="" className={styles.logo} />
          <span className={styles.brandName}>{t('common.appName')}</span>
        </div>
        <div className={styles.tools}>
          <ColorModeToggle />
          <span className={styles.user} title={t('shell.signedInAs', { name: user.displayName })}>
            {user.displayName}
          </span>
          <IconButton label={t('shell.logout')} onClick={onLogout}>
            <LogOut aria-hidden="true" />
          </IconButton>
        </div>
      </header>
      <nav ref={areaRef} className={styles.dock} aria-label={t('nav.label')}>
        <ul className={styles.dockList}>
          {navItems.map(({ to, labelKey, icon: Icon, phone }) => (
            <li key={to} data-phone={phone} className={styles[`phone-${phone}`]}>
              <NavLink to={to} end={to === '/'} className={linkClass}>
                <Icon aria-hidden="true" className={styles.dockIcon} />
                <span className={styles.dockLabel}>{t(`nav.${labelKey}`)}</span>
              </NavLink>
            </li>
          ))}
          {moreItems.length > 0 && (
            <li className={styles.moreItem}>
              <button
                ref={buttonRef}
                type="button"
                className={styles.dockLink}
                aria-expanded={open}
                aria-controls={menuId}
                onClick={toggle}
              >
                <Ellipsis aria-hidden="true" className={styles.dockIcon} />
                <span className={styles.dockLabel}>{t('nav.more')}</span>
              </button>
            </li>
          )}
        </ul>
        {open && (
          <ul id={menuId} className={styles.moreMenu} aria-label={t('nav.moreLabel')}>
            {moreItems.map(({ to, labelKey, icon: Icon }) => (
              <li key={to}>
                <NavLink
                  to={to}
                  className={({ isActive }) =>
                    [styles.moreLink, isActive ? styles.active : ''].filter(Boolean).join(' ')
                  }
                  onClick={close}
                >
                  <Icon aria-hidden="true" className={styles.dockIcon} />
                  {t(`nav.${labelKey}`)}
                </NavLink>
              </li>
            ))}
          </ul>
        )}
      </nav>
      <main id="main" className={styles.main} tabIndex={-1}>
        <AppUpdateBanner />
        {children}
      </main>
    </div>
  );
}
