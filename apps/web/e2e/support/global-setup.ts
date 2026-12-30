import { CHAT_APPS, DEFAULT_SECOND_APP, type ChatApp } from '@motorent/contracts/chat';
import type { FullConfig } from '@playwright/test';
import {
  homePictureFiles,
  SEED_GUIDE,
  SEED_LAW_GUIDE,
  SEED_MEDIA_GUIDE,
  SEED_MODEL_DESCRIPTION_EN,
  SEED_MODELS,
  SEED_PLATES,
  seedDepthMap,
  seedGreenLead,
  seedGuide,
  seedHomeHero,
  seedIslands,
  seedLawGuide,
  seedMediaGuide,
  seedModelPhotos,
  seedModels,
  seedPages,
} from './seed';
import { SEED_PICK_BIKES, seedPickModel, writtenDate } from './seed-units';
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
/** A new stack's shop has no name; this one's letters need the Vietnamese face. */
const TEST_SHORT_NAME = 'Tiệm thử';
export const TEST_PHONE = '+84 905 000 222';
/** Free within 2 km, then 15 000 a km: the prices page's delivery rule. */
export const TEST_DELIVERY = { freeDistanceMeters: 2_000, feePerKmVnd: 15_000 };

/** Where the shop is: the delivery map on the prices page is drawn around it. */
export const TEST_MAP_POINT = { lat: 16.0544, lng: 108.2022 };
/** The shop's score on Google, and the page where guests read the reviews. */
export const TEST_RATING = { stars: 4.8, reviewCount: 120 };
export const TEST_REVIEW_URL = 'https://example.com/e2e-reviews';

const POLL_MS = 3_000;
/** The site caches the api's answers for 45 s, and serves the old answer once more while it reads. */
const CACHE_WAIT_MS = 150_000;

/**
 * Every chat app on, a shop phone, a delivery rule, the shop's map point and Google score, so each
 * test sees the same page; the shop's own settings come back when the run ends (the admin's e2e
 * expects its own channels), and also when this setup fails half-way. The seed models, their
 * pictures, the hero pictures and the guide (seed.ts) stay.
 */
export default async function globalSetup(config: FullConfig): Promise<() => Promise<void>> {
  const api = await ownerApi();
  const found = await readSettings(api);
  // The name stays after the run, like the seed models: Lighthouse measures the same shop.
  const named = found.shopName !== '' || found.shortName !== '';
  const saved = named ? found : { ...found, shortName: TEST_SHORT_NAME };
  const restore = async () => {
    // Signed in anew: a session lasts 15 minutes, a run on a slow machine longer.
    const owner = await ownerApi();
    await writeChatSettings(owner, {
      chatChannels: saved.chatChannels,
      secondApps: saved.secondApps,
      googleRating: saved.googleRating,
      googleReviewUrl: saved.googleReviewUrl,
    });
    await writeShopSettings(owner, saved);
    await owner.dispose();
    await api.dispose();
  };

  try {
    await seedModels(api);
    await seedModelPhotos(api);
    await seedGreenLead(api);
    const dueBack = writtenDate(await seedPickModel(api));
    await seedDepthMap(api);
    await seedHomeHero(api);
    await seedIslands(api);
    await seedLawGuide(api);
    await seedGuide(api);
    await seedMediaGuide(api);
    await seedPages(api);
    await writeShopSettings(api, {
      ...saved,
      phone: TEST_PHONE,
      delivery: TEST_DELIVERY,
      mapPoint: TEST_MAP_POINT,
    });
    await writeChatSettings(api, {
      chatChannels: CHAT_APPS.map((app) => ({ app, handle: TEST_HANDLES[app], enabled: true })),
      secondApps: DEFAULT_SECOND_APP,
      googleRating: TEST_RATING,
      googleReviewUrl: TEST_REVIEW_URL,
    });

    // Wait until the site shows them: KakaoTalk on the Korean page, the call link, the seed bikes
    // and guide, and on the home page the hero pictures, the Evo's island and Lead's photo.
    const homeFiles = await homePictureFiles(api);
    const baseURL = config.projects[0]?.use.baseURL ?? 'http://127.0.0.1:3000';
    const deadline = Date.now() + CACHE_WAIT_MS;
    for (;;) {
      const html = await (await fetch(`${baseURL}/ko`)).text();
      const bikes = await (await fetch(`${baseURL}/en/bikes`)).text();
      const guide = await fetch(`${baseURL}/en/guides/${SEED_GUIDE.en.slug}`);
      const guideHtml = guide.status === 200 ? await guide.text() : '';
      const media = await fetch(`${baseURL}/en/guides/${SEED_MEDIA_GUIDE.slug}`);
      const guides = await (await fetch(`${baseURL}/en/guides`)).text();
      const prices = await (await fetch(`${baseURL}/en/prices`)).text();
      const home = await (await fetch(`${baseURL}/en`)).text();
      const faq = await fetch(`${baseURL}/en/faq`);
      const about = await fetch(`${baseURL}/vi/about`);
      const bike = await (await fetch(`${baseURL}/en/bikes/${SEED_MODELS.evo.slug}`)).text();
      if (
        html.includes('aria-label="카카오톡"') &&
        html.includes('href="tel:+84905000222"') &&
        bikes.includes(SEED_MODELS.evo.name) &&
        bikes.includes(SEED_MODELS.lead.name) &&
        bikes.includes(SEED_PLATES.leadGreen) &&
        bikes.includes(SEED_PICK_BIKES.red.plate) &&
        // On a stack seeded some days ago the rental was extended: the site has the new day.
        bikes.includes(`${SEED_PICK_BIKES.rented.plate}, rented out, back on ${dueBack}`) &&
        guideHtml.includes(SEED_GUIDE.en.mapLabel) &&
        media.status === 200 &&
        guides.includes(SEED_LAW_GUIDE.title) &&
        prices.includes('Open in Google Maps') &&
        home.includes(TEST_REVIEW_URL) &&
        homeFiles.every((file) => home.includes(file)) &&
        // The depth maps of the home page's first island bike and the model page's photo.
        home.includes('.depth-') &&
        bike.includes('.depth-') &&
        faq.status === 200 &&
        about.status === 200 &&
        bike.includes(SEED_MODEL_DESCRIPTION_EN)
      ) {
        break;
      }
      if (Date.now() > deadline)
        throw new Error('The site never showed the test settings, bikes and home pictures.');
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
