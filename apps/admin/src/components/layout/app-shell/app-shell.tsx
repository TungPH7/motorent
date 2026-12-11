import logoUrl from '@motorent/brand/logo/logo-mark.svg';
import type { SessionUser } from '@motorent/contracts/auth';
import { LogOut } from 'lucide-react';
import type { ReactNode } from 'react';
import { NavLink } from 'react-router';
import { useTranslations } from 'use-intl';
import { IconButton } from '~/components/ui/button/icon-button';
import { ColorModeToggle } from '~/lib/theme/color-mode-toggle';
import styles from './app-shell.module.css';
import { useAppShell } from './use-app-shell';

export interface AppShellProps {
  user: SessionUser;
  onLogout: () => void;
  children: ReactNode;
}

/**
 * Frame of every signed-in screen: top bar (logo, light/dark, user, sign out) and the navigation —
 * a vertical dock on wide screens, a bottom bar at 760px and below (Vitrea's breakpoint).
 */
export function AppShell({ user, onLogout, children }: AppShellProps) {
  const t = useTranslations();
  const { navItems } = useAppShell(user.role);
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
      <nav className={styles.dock} aria-label={t('nav.label')}>
        <ul className={styles.dockList}>
          {navItems.map(({ to, labelKey, icon: Icon }) => (
            <li key={to}>
              <NavLink
                to={to}
                end={to === '/'}
                className={({ isActive }) =>
                  [styles.dockLink, isActive ? styles.active : ''].filter(Boolean).join(' ')
                }
              >
                <Icon aria-hidden="true" className={styles.dockIcon} />
                <span className={styles.dockLabel}>{t(`nav.${labelKey}`)}</span>
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
      <main id="main" className={styles.main} tabIndex={-1}>
        {children}
      </main>
    </div>
  );
}
