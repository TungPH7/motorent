'use client';

import type { AnchorHTMLAttributes } from 'react';
import { useContactTracker } from '~/lib/measurement/contact-tracking-context';
import type { ContactMethod } from '~/lib/measurement/gtag';

interface ContactLinkProps extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'onClick'> {
  /** What a click counts for: the chat app, or the call button. */
  method: ContactMethod;
}

/** A link to a chat app or a phone call that counts the click as a lead while measuring. */
export function ContactLink({ method, children, ...anchor }: ContactLinkProps) {
  const track = useContactTracker();
  return (
    <a {...anchor} onClick={() => track(method)}>
      {children}
    </a>
  );
}
