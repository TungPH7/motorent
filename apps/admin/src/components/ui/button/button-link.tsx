import { Link, type LinkProps } from 'react-router';
import type { ButtonVariant } from './button';
import styles from './button.module.css';

export interface ButtonLinkProps extends LinkProps {
  variant: ButtonVariant;
  size?: 'md' | 'sm';
}

/** A link that looks like a button, for actions that open another screen ("Add…"). */
export function ButtonLink({ variant, size = 'md', className, ...rest }: ButtonLinkProps) {
  return (
    <Link
      {...rest}
      className={[styles.button, styles[variant], styles[size], className]
        .filter(Boolean)
        .join(' ')}
    />
  );
}
