'use client';

import { createContext, useContext } from 'react';
import { trackContact, type ContactMethod, type ConversionConfig } from './gtag';

/** The Ads side of the conversion events; null while measurement is off (the default). */
export const ContactTrackingContext = createContext<ConversionConfig | null>(null);

/** A function that counts a click on a chat or call button; it does nothing while measurement is off. */
export function useContactTracker(): (method: ContactMethod) => void {
  const config = useContext(ContactTrackingContext);
  return (method) => trackContact(method, config);
}
