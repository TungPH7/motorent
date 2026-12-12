import type { Role } from '@motorent/contracts/roles';
import { useMemo } from 'react';
import { NAV_ITEMS, type NavItem } from './nav-items';

/** The navigation items this role may see, and those a phone keeps under "more". */
export function useAppShell(role: Role): {
  navItems: readonly NavItem[];
  moreItems: readonly NavItem[];
} {
  return useMemo(() => {
    const navItems = NAV_ITEMS.filter((item) => item.allowed.includes(role));
    return { navItems, moreItems: navItems.filter((item) => item.phone === 'more') };
  }, [role]);
}
