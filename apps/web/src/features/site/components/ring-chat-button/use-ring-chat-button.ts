'use client';

import type { ChatApp } from '@motorent/contracts/chat';
import { useState } from 'react';
import { useContactTracker } from '~/lib/measurement/contact-tracking-context';

/** The ring button's WeChat sheet; opening it counts as a contact, as a link's click does. */
export function useRingChatButton(app: ChatApp) {
  const track = useContactTracker();
  const [wechatOpen, setWechatOpen] = useState(false);
  return {
    wechatOpen,
    openWechat: () => {
      track(app);
      setWechatOpen(true);
    },
    closeWechat: () => setWechatOpen(false),
  };
}
