'use client';

import type { PublicSite } from '@motorent/contracts/public-site';
import { useLocale, useTranslations } from 'next-intl';
import { useId, useMemo, useState, type KeyboardEvent, type RefObject } from 'react';
import { defaultLocale, isLocale } from '~/config/i18n';
import { chatButtons } from '~/lib/chat/chat-buttons';
import { useHideOnScroll } from '../../model/use-hide-on-scroll';

/**
 * The dock's buttons and state: the list behind the plus, hiding on scroll, the WeChat sheet.
 * Esc closes the list and puts focus back on the plus button (`plusRef`).
 */
export function useChatDock(site: PublicSite, plusRef: RefObject<HTMLButtonElement | null>) {
  const t = useTranslations('chat');
  const active = useLocale();
  const locale = isLocale(active) ? active : defaultLocale;
  const prefill = t('prefill');
  const buttons = useMemo(() => chatButtons(locale, site, prefill), [locale, site, prefill]);
  const hidden = useHideOnScroll();
  const [open, setOpen] = useState(false);
  const [wechatOpen, setWechatOpen] = useState(false);
  const listId = useId();

  // The list closes as the dock slides away (adjusted while rendering, not in an effect).
  const [wasHidden, setWasHidden] = useState(hidden);
  if (hidden !== wasHidden) {
    setWasHidden(hidden);
    if (hidden) setOpen(false);
  }

  // With no chat app, the call button stands alone instead of behind a plus.
  const callAlone = buttons.main.length === 0 ? buttons.call : null;
  const showPlus = buttons.more.length > 0 || (buttons.call !== null && callAlone === null);

  return {
    t,
    buttons,
    callAlone,
    showPlus,
    hidden,
    open,
    listId,
    toggle: () => setOpen((value) => !value),
    onKeyDown: (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || !open) return;
      setOpen(false);
      plusRef.current?.focus();
    },
    wechatOpen,
    openWechat: () => setWechatOpen(true),
    closeWechat: () => setWechatOpen(false),
    isEmpty: buttons.main.length === 0 && buttons.call === null,
  };
}
