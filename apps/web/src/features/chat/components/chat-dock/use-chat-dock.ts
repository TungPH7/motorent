'use client';

import { useTranslations } from 'next-intl';
import { useEffect, useId, useState, type RefObject } from 'react';
import type { ChatButtons } from '~/lib/chat/chat-buttons';
import { useGiveWay } from '../../model/use-give-way';
import { useHideOnScroll } from '../../model/use-hide-on-scroll';

/**
 * The dock's buttons and state: the list behind the plus, hiding on scroll, the WeChat sheet.
 * Esc closes the list and puts focus back on the plus button (`plusRef`). With `giveWayTo` (an
 * element's id) the dock also stays hidden while that element is on screen.
 */
export function useChatDock(
  buttons: ChatButtons,
  plusRef: RefObject<HTMLButtonElement | null>,
  giveWayTo?: string,
) {
  const t = useTranslations('chat');
  const scrolledAway = useHideOnScroll();
  const givingWay = useGiveWay(giveWayTo);
  const hidden = scrolledAway || givingWay;
  const [open, setOpen] = useState(false);
  const [wechatOpen, setWechatOpen] = useState(false);
  const listId = useId();

  // The list closes as the dock slides away (adjusted while rendering, not in an effect).
  const [wasHidden, setWasHidden] = useState(hidden);
  if (hidden !== wasHidden) {
    setWasHidden(hidden);
    if (hidden) setOpen(false);
  }

  // Esc closes the open list wherever the focus is (Safari does not focus a button it clicks),
  // except while the WeChat sheet is open: that Esc is the sheet's.
  useEffect(() => {
    if (!open || wechatOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setOpen(false);
      plusRef.current?.focus();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open, wechatOpen, plusRef]);

  // With no chat app, the call button stands alone instead of behind a plus.
  const callAlone = buttons.main.length === 0 ? buttons.call : null;
  const showPlus = buttons.more.length > 0 || (buttons.call !== null && callAlone === null);

  return {
    t,
    callAlone,
    showPlus,
    hidden,
    /** On the home hero, and not scrolled away: a phone still shows the first button (CSS). */
    givingWay: givingWay && !scrolledAway,
    open,
    listId,
    toggle: () => setOpen((value) => !value),
    wechatOpen,
    openWechat: () => setWechatOpen(true),
    closeWechat: () => setWechatOpen(false),
  };
}
