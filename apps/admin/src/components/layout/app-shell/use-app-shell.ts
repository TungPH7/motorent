import type { Role } from '@motorent/contracts/roles';
import { useMemo } from 'react';
import { NAV_ITEMS, type NavItem } from './nav-items';

/** The navigation items this role may see. */
export function useAppShell(role: Role): { navItems: readonly NavItem[] } {
  const navItems = useMemo(() => NAV_ITEMS.filter((item) => item.allowed.includes(role)), [role]);
  return { navItems };
}
