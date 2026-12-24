'use client';

import { needsConsentBanner } from '@motorent/contracts/measurement';
import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import {
  CONSENT_REOPEN_EVENT,
  readConsent,
  updateConsentCommand,
  writeConsent,
  type ConsentChoice,
} from '~/lib/measurement/consent';

type BannerMode = 'auto' | 'reopened' | 'closed';

const noopSubscribe = () => () => {};

/** False while rendering on the server and hydrating, true afterwards: the browser's turn. */
function useMounted(): boolean {
  return useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
}

/**
 * The banner's state. It decides after mount, because only the browser knows the time zone and
 * the stored choice; until then nothing is drawn. A stored choice is sent to gtag at once, since
 * the defaults deny the EEA, UK and CH on every page load.
 */
export function useConsentBanner() {
  const t = useTranslations('consent');
  const mounted = useMounted();
  const [mode, setMode] = useState<BannerMode>('auto');
  const acceptRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const stored = readConsent(window.localStorage);
    if (stored !== null) window.gtag?.(...updateConsentCommand(stored));
    const reopen = () => setMode('reopened');
    window.addEventListener(CONSENT_REOPEN_EVENT, reopen);
    return () => window.removeEventListener(CONSENT_REOPEN_EVENT, reopen);
  }, []);

  const asks =
    mounted &&
    mode === 'auto' &&
    readConsent(window.localStorage) === null &&
    needsConsentBanner(Intl.DateTimeFormat().resolvedOptions().timeZone);
  const visible = mode === 'reopened' || asks;

  // A guest who asked for the banner again reaches it by keyboard at once.
  useEffect(() => {
    if (mode === 'reopened') acceptRef.current?.focus();
  }, [mode]);

  const choose = (choice: ConsentChoice) => {
    writeConsent(window.localStorage, choice, new Date());
    window.gtag?.(...updateConsentCommand(choice));
    setMode('closed');
  };

  return {
    t,
    visible,
    acceptRef,
    accept: () => choose('granted'),
    decline: () => choose('denied'),
  };
}
