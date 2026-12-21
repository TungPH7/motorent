import type { Role } from '@motorent/contracts/roles';
import { useMemo } from 'react';
import { NAV_ITEMS, type NavItem } from './nav-items';

/** How many screens the phone bar holds. */
const PHONE_BAR_SIZE = 4;

/** The navigation items this role may see, and those a phone keeps under "more". */
export function useAppShell(role: Role): {
  navItems: readonly NavItem[];
  moreItems: readonly NavItem[];
} {
  return useMemo(() => {
    const allowed = NAV_ITEMS.filter((item) => item.allowed.includes(role));
    // A role with few screens has room for all of them in the phone bar.
    const navItems =
      allowed.length <= PHONE_BAR_SIZE
        ? allowed.map((item): NavItem => ({ ...item, phone: 'bar' }))
        : allowed;
    return { navItems, moreItems: navItems.filter((item) => item.phone === 'more') };
  }, [role]);
}
