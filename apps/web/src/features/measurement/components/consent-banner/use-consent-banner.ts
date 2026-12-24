'use client';

import { needsConsentBanner } from '@motorent/contracts/consent-regions';
import { useTranslations } from 'next-intl';
import { useEffect, useId, useRef, useState, useSyncExternalStore } from 'react';
import {
  browserStorage,
  CONSENT_REOPEN_EVENT,
  readConsent,
  updateConsentCommand,
  writeConsent,
  type ConsentChoice,
} from '~/lib/measurement/consent';
import { pageGtag } from '~/lib/measurement/gtag';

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
 * the stored choice; until then nothing is drawn. Re-applying a stored choice to gtag on each page
 * load is the measurement loader's job, not the banner's.
 */
export function useConsentBanner() {
  const t = useTranslations('consent');
  const mounted = useMounted();
  const [mode, setMode] = useState<BannerMode>('auto');
  const titleId = useId();
  const regionRef = useRef<HTMLElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const reopen = () => {
      openerRef.current =
        document.activeElement instanceof HTMLElement ? document.activeElement : null;
      setMode('reopened');
    };
    window.addEventListener(CONSENT_REOPEN_EVENT, reopen);
    return () => window.removeEventListener(CONSENT_REOPEN_EVENT, reopen);
  }, []);

  const asks =
    mounted &&
    mode === 'auto' &&
    needsConsentBanner(Intl.DateTimeFormat().resolvedOptions().timeZone) &&
    readConsent(browserStorage(), new Date()) === null;
  const visible = mode === 'reopened' || asks;

  // A guest who asked for the banner again lands on it, ready to Tab to its buttons.
  useEffect(() => {
    if (mode === 'reopened') regionRef.current?.focus();
  }, [mode]);

  const choose = (choice: ConsentChoice) => {
    writeConsent(browserStorage(), choice, new Date());
    pageGtag()?.(...updateConsentCommand(choice));
    setMode('closed');
    // Back to the link that opened the banner, if there was one.
    const opener = openerRef.current;
    openerRef.current = null;
    if (opener?.isConnected) opener.focus();
  };

  return {
    t,
    visible,
    titleId,
    regionRef,
    accept: () => choose('granted'),
    decline: () => choose('denied'),
  };
}
