import { CHAT_APPS, type ChatApp } from '@motorent/contracts/chat';
import type { FullConfig } from '@playwright/test';
import { ownerApi, readSettings, writeChatSettings, writeShopSettings } from './shop-api';

/** Made-up handles, one per app, in the shape each app's check accepts. */
export const TEST_HANDLES: Record<ChatApp, string> = {
  WHATSAPP: '+84 905 000 111',
  MESSENGER: 'tiemthu.danang',
  KAKAOTALK: 'https://open.kakao.com/o/sTiemThu',
  LINE: 'tiemthu',
  WECHAT: 'tiemthu_dn',
  ZALO: '0905 000 111',
};
export const TEST_PHONE = '+84 905 000 222';

const POLL_MS = 3_000;
/** The site caches the api's answers for 45 s, and serves the old answer once more while it reads. */
const CACHE_WAIT_MS = 150_000;

/**
 * Every chat app on and a shop phone, so each test sees the same buttons; the shop's own settings
 * come back when the run ends (the admin's e2e expects its own channels), and also when this setup
 * fails half-way.
 */
export default async function globalSetup(config: FullConfig): Promise<() => Promise<void>> {
  const api = await ownerApi();
  const saved = await readSettings(api);
  const restore = async () => {
    await writeChatSettings(api, {
      chatChannels: saved.chatChannels,
      googleReviewUrl: saved.googleReviewUrl,
    });
    await writeShopSettings(api, saved);
    await api.dispose();
  };

  try {
    await writeShopSettings(api, { ...saved, phone: TEST_PHONE });
    await writeChatSettings(api, {
      chatChannels: CHAT_APPS.map((app) => ({ app, handle: TEST_HANDLES[app], enabled: true })),
      googleReviewUrl: saved.googleReviewUrl,
    });

    // Wait until the site shows them: KakaoTalk on the Korean page, and the call link.
    const baseURL = config.projects[0]?.use.baseURL ?? 'http://127.0.0.1:3000';
    const deadline = Date.now() + CACHE_WAIT_MS;
    for (;;) {
      const html = await (await fetch(`${baseURL}/ko`)).text();
      if (html.includes('aria-label="카카오톡"') && html.includes('href="tel:+84905000222"')) break;
      if (Date.now() > deadline) throw new Error('The site never showed the test chat settings.');
      await new Promise((resolve) => setTimeout(resolve, POLL_MS));
    }
  } catch (error) {
    // Put the shop back before failing, keeping the setup's own error.
    await restore().catch((restoreError: unknown) => {
      console.error('Could not restore the shop settings:', restoreError);
    });
    throw error;
  }
  return restore;
}
