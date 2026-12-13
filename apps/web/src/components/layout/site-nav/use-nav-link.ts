'use client';

import { usePathname } from '~/i18n/navigation';

/** True on the page a link points to, and on the pages under it (a model under the bikes). */
export function useIsCurrentPage(href: string): boolean {
  const pathname = usePathname();
  return pathname === href || pathname.startsWith(`${href}/`);
}
