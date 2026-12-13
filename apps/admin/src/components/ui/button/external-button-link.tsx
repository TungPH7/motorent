import type { AnchorHTMLAttributes } from 'react';
import type { ButtonVariant } from './button';
import styles from './button.module.css';

export interface ExternalButtonLinkProps extends AnchorHTMLAttributes<HTMLAnchorElement> {
  href: string;
  variant: ButtonVariant;
  size?: 'md' | 'sm';
}

/** A link out of A2 (a chat app, a map) that looks like a button; it opens in a new tab. */
export function ExternalButtonLink({
  variant,
  size = 'md',
  className,
  children,
  ...rest
}: ExternalButtonLinkProps) {
  return (
    <a
      target="_blank"
      rel="noopener noreferrer"
      {...rest}
      className={[styles.button, styles[variant], styles[size], className]
        .filter(Boolean)
        .join(' ')}
    >
      {children}
    </a>
  );
}
