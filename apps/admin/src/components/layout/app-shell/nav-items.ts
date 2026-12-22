import type { Role } from '@motorent/contracts/roles';
import {
  Bike,
  CalendarDays,
  ChartColumn,
  Contact,
  FileSignature,
  History,
  House,
  NotebookPen,
  Newspaper,
  ScanSearch,
  Settings,
  Users,
  Wallet,
  type LucideIcon,
} from 'lucide-react';

export interface NavItem {
  to: string;
  /** Key under `nav` in the messages. */
  labelKey:
    | 'home'
    | 'calendar'
    | 'holds'
    | 'contracts'
    | 'customers'
    | 'fleet'
    | 'cash'
    | 'lookup'
    | 'content'
    | 'revenue'
    | 'audit'
    | 'users'
    | 'settings';
  icon: LucideIcon;
  allowed: readonly Role[];
  /** On a phone: in the bottom bar (four at most), or in the "more" list. */
  phone: 'bar' | 'more';
}

/** Main navigation, in order. Later plans add their screens here, most of them under "more". */
export const NAV_ITEMS: readonly NavItem[] = [
  { to: '/', labelKey: 'home', icon: House, allowed: ['OWNER', 'STAFF'], phone: 'bar' },
  {
    to: '/calendar',
    labelKey: 'calendar',
    icon: CalendarDays,
    allowed: ['OWNER', 'STAFF'],
    phone: 'bar',
  },
  { to: '/holds', labelKey: 'holds', icon: NotebookPen, allowed: ['OWNER', 'STAFF'], phone: 'bar' },
  {
    to: '/contracts',
    labelKey: 'contracts',
    icon: FileSignature,
    allowed: ['OWNER', 'STAFF'],
    phone: 'more',
  },
  {
    to: '/customers',
    labelKey: 'customers',
    icon: Contact,
    allowed: ['OWNER', 'STAFF'],
    phone: 'bar',
  },
  { to: '/fleet', labelKey: 'fleet', icon: Bike, allowed: ['OWNER', 'STAFF'], phone: 'more' },
  { to: '/cash', labelKey: 'cash', icon: Wallet, allowed: ['OWNER', 'STAFF'], phone: 'more' },
  {
    to: '/lookup/fine',
    labelKey: 'lookup',
    icon: ScanSearch,
    allowed: ['OWNER', 'STAFF'],
    phone: 'more',
  },
  {
    to: '/content',
    labelKey: 'content',
    icon: Newspaper,
    allowed: ['OWNER', 'WRITER'],
    phone: 'more',
  },
  { to: '/revenue', labelKey: 'revenue', icon: ChartColumn, allowed: ['OWNER'], phone: 'more' },
  { to: '/audit', labelKey: 'audit', icon: History, allowed: ['OWNER'], phone: 'more' },
  { to: '/users', labelKey: 'users', icon: Users, allowed: ['OWNER'], phone: 'more' },
  { to: '/settings', labelKey: 'settings', icon: Settings, allowed: ['OWNER'], phone: 'more' },
];
