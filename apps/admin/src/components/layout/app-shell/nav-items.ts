import type { Role } from '@motorent/contracts/roles';
import { Bike, House, Settings, Users, type LucideIcon } from 'lucide-react';

export interface NavItem {
  to: string;
  /** Key under `nav` in the messages. */
  labelKey: 'home' | 'fleet' | 'users' | 'settings';
  icon: LucideIcon;
  allowed: readonly Role[];
}

/** Main navigation, in order. Later plans add their screens here. */
export const NAV_ITEMS: readonly NavItem[] = [
  { to: '/', labelKey: 'home', icon: House, allowed: ['OWNER', 'STAFF'] },
  { to: '/fleet', labelKey: 'fleet', icon: Bike, allowed: ['OWNER', 'STAFF'] },
  { to: '/users', labelKey: 'users', icon: Users, allowed: ['OWNER'] },
  { to: '/settings', labelKey: 'settings', icon: Settings, allowed: ['OWNER'] },
];
