'use client';

import type { ReactNode } from 'react';
import { ContactTrackingContext } from './contact-tracking-context';
import type { ConversionConfig } from './gtag';

/** Gives the chat and call buttons the conversion settings the layout read on the server. */
export function ContactTrackingProvider({
  config,
  children,
}: {
  config: ConversionConfig | null;
  children: ReactNode;
}) {
  return <ContactTrackingContext value={config}>{children}</ContactTrackingContext>;
}
