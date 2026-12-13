import type { ReactNode } from 'react';

/** Stands in for ~/i18n/navigation in component tests: plain links, a fixed current path. */
export function navigationMock(pathname = '/') {
  return {
    Link: ({ href, children, ...rest }: { href: string; children: ReactNode }) => (
      <a href={href} {...rest}>
        {children}
      </a>
    ),
    usePathname: () => pathname,
    getPathname: ({ locale, href }: { locale: string; href: string }) =>
      `/${locale}${href === '/' ? '' : href}`,
  };
}
