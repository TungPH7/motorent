import { randomUUID } from 'node:crypto';
import {
  articleBodySchema,
  bodyPhotoIds,
  EMPTY_ARTICLE_BODY,
  type ArticleBody,
} from '@motorent/contracts/article-body';
import {
  articleListItemSchema,
  articleSchema,
  createArticleRequestSchema,
  publishRequestSchema,
  saveTranslationRequestSchema,
  articleTargetsSchema,
  type Article,
  type ArticleTarget,
  type SitePage,
} from '@motorent/contracts/articles';
import {
  bikeModelSchema,
  createBikeModelRequestSchema,
  createVehicleRequestSchema,
  fleetResponseSchema,
  type CreateBikeModelRequest,
  type TechnicalStatus,
} from '@motorent/contracts/fleet';
import { locationListResponseSchema, locationSchema } from '@motorent/contracts/locations';
import {
  photoListResponseSchema,
  photoSchema,
  photoUploadFieldsSchema,
} from '@motorent/contracts/photos';
import { publicBikeModelListSchema } from '@motorent/contracts/public-site';
import type { SiteLocale } from '@motorent/contracts/locales';
import { shopValueChoiceSchema } from '@motorent/contracts/shop-values';
import { chromium, type APIRequestContext } from '@playwright/test';
import { z } from 'zod';

/**
 * Two made-up models the site's e2e reads: an electric one with a photo and a bike ready today
 * (the home page's still), a scooter whose only bike is in maintenance. Cheaper than any model
 * A2's e2e makes (150 000 a day), so both are among the home page's first six.
 */
export const SEED_MODELS = {
  evo: {
    name: 'e2e Evo',
    slug: 'e2e-evo',
    type: 'ELECTRIC',
    licenseClass: 'NONE',
    engineCc: null,
    motorWatts: 1_500,
    topSpeedKmh: 49,
    storageLiters: 17,
    seatHeightMm: 750,
    weightKg: 97,
    rangeKm: 80,
    dayVnd: 90_000,
    weekVnd: 540_000,
    monthVnd: 1_800_000,
    hourVnd: 25_000,
    depositVnd: 1_000_000,
    islandLandmark: null,
  },
  lead: {
    name: 'e2e Lead',
    slug: 'e2e-lead',
    type: 'SCOOTER',
    licenseClass: 'A1',
    engineCc: 125,
    motorWatts: null,
    topSpeedKmh: 90,
    storageLiters: 37,
    seatHeightMm: 760,
    weightKg: 113,
    rangeKm: null,
    dayVnd: 120_000,
    weekVnd: 700_000,
    monthVnd: 2_200_000,
    hourVnd: 30_000,
    depositVnd: 2_000_000,
    islandLandmark: null,
  },
} satisfies Record<string, CreateBikeModelRequest>;

/** Each model's one bike: a made-up plate, and whether it can be rented today. */
const SEED_VEHICLES: Record<keyof typeof SEED_MODELS, { plate: string; status: TechnicalStatus }> =
  {
    evo: { plate: '43E2E-000.01', status: 'AVAILABLE' },
    lead: { plate: '43E2E-000.02', status: 'IN_MAINTENANCE' },
  };

/** The photo's size: a phone photo's 4:3, large enough for the home page's still. */
const PHOTO_WIDTH = 1600;
const PHOTO_HEIGHT = 1200;

async function json(
  response: Awaited<ReturnType<APIRequestContext['get']>>,
  what: string,
): Promise<unknown> {
  if (!response.ok()) {
    throw new Error(`${what} failed: ${response.status()} ${await response.text()}`);
  }
  return response.json();
}

/** The e2e Evo's photo: 3:2, so the site's 4:3 frames must crop its sides (object-fit: cover). */
const EVO_PHOTO_WIDTH = 1600;
const EVO_PHOTO_HEIGHT = 1067;
/** One diagonal stripe's width across (px), and the soft part that blends it into the next. */
const STRIPE_PX = 200;
const STRIPE_BLEND_PX = 60;

/**
 * Soft-edged diagonal stripes in three colours over the whole photo (no person or place in it): a
 * canvas that is mirrored, shifted, zoomed or cropped differently from the still image changes many
 * pixels, so the swap test sees it. The soft edges keep the sub-pixel differences of two resamplers
 * (the browser's image scaling and WebGL's) below the test's tolerance.
 */
async function stripedPhoto(): Promise<Buffer> {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    const base64 = await page.evaluate(
      ({ width, height, stripe, blend }) => {
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const context = canvas.getContext('2d');
        if (context) {
          const colours = ['#c0111f', '#f4f4f5', '#18181b'];
          // A gradient at 45 degrees: its far end is past the bottom right corner.
          const reach = (width + height) / 2;
          const length = reach * Math.SQRT2;
          const gradient = context.createLinearGradient(0, 0, reach, reach);
          for (let index = 0; index * stripe < length; index += 1) {
            const colour = colours[index % colours.length] ?? '';
            gradient.addColorStop((index * stripe) / length, colour);
            gradient.addColorStop(Math.min(1, ((index + 1) * stripe - blend) / length), colour);
          }
          context.fillStyle = gradient;
          context.fillRect(0, 0, width, height);
        }
        return canvas.toDataURL('image/jpeg', 0.8).split(',')[1] ?? '';
      },
      {
        width: EVO_PHOTO_WIDTH,
        height: EVO_PHOTO_HEIGHT,
        stripe: STRIPE_PX,
        blend: STRIPE_BLEND_PX,
      },
    );
    return Buffer.from(base64, 'base64');
  } finally {
    await browser.close();
  }
}

/** A red JPEG drawn by the browser's canvas (no person or place in it), as A2's e2e makes one. */
async function redPhoto(): Promise<Buffer> {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    const base64 = await page.evaluate(
      ({ width, height }) => {
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const context = canvas.getContext('2d');
        if (context) {
          context.fillStyle = '#c0111f';
          context.fillRect(0, 0, width, height);
          context.fillStyle = '#18181b';
          context.fillRect(width * 0.2, height * 0.55, width * 0.6, height * 0.12);
        }
        return canvas.toDataURL('image/jpeg', 0.8).split(',')[1] ?? '';
      },
      { width: PHOTO_WIDTH, height: PHOTO_HEIGHT },
    );
    return Buffer.from(base64, 'base64');
  } finally {
    await browser.close();
  }
}

/** The first location in use, or one made for the tests on a stack that has none. */
async function locationId(api: APIRequestContext): Promise<string> {
  const { data } = locationListResponseSchema.parse(
    await json(await api.get('/api/v1/locations'), 'GET locations'),
  );
  const active = data.find((location) => location.isActive);
  if (active) return active.id;
  const created = locationSchema.parse(
    await json(
      await api.post('/api/v1/locations', {
        data: { name: 'e2e location', address: '1 Test Street, Da Nang' },
      }),
      'POST location',
    ),
  );
  return created.id;
}

/**
 * Makes the seed models through the api as the owner would (model, bike, photo), skipping a model
 * whose slug the public api already lists. The data stays in the stack's database.
 */
export async function seedModels(api: APIRequestContext): Promise<void> {
  const listed = publicBikeModelListSchema.parse(
    await json(await api.get('/api/v1/public/bike-models'), 'GET public bike models'),
  );
  const missing = (Object.keys(SEED_MODELS) as (keyof typeof SEED_MODELS)[]).filter(
    (key) => !listed.data.some((model) => model.slug === SEED_MODELS[key].slug),
  );
  if (missing.length === 0) return;

  const location = await locationId(api);
  const photo = missing.includes('evo') ? await stripedPhoto() : null;
  for (const key of missing) {
    const model = bikeModelSchema.parse(
      await json(
        await api.post('/api/v1/bike-models', {
          data: createBikeModelRequestSchema.parse(SEED_MODELS[key]),
        }),
        `POST bike model ${key}`,
      ),
    );
    await json(
      await api.post('/api/v1/vehicles', {
        data: createVehicleRequestSchema.parse({
          plate: SEED_VEHICLES[key].plate,
          bikeModelId: model.id,
          locationId: location,
          color: 'Red',
          purchasedOn: '2026-01-15',
          purchaseCondition: 'NEW',
          warrantyUntil: null,
          odometerKm: 1_200,
          technicalStatus: SEED_VEHICLES[key].status,
        }),
      }),
      `POST vehicle ${key}`,
    );
    if (key === 'evo' && photo) {
      const fields = photoUploadFieldsSchema.parse({
        clientId: randomUUID(),
        ownerType: 'BIKE_MODEL',
        kind: 'BIKE_MODEL',
        ownerId: model.id,
        takenAt: '',
      });
      await json(
        await api.post('/api/v1/photos', {
          multipart: {
            ...fields,
            takenAt: '',
            file: { name: `${fields.clientId}.jpg`, mimeType: 'image/jpeg', buffer: photo },
          },
        }),
        'POST photo',
      );
    }
  }
}

/** The depth map's long edge, as A2's maker makes it; its height follows the photo's ratio. */
const DEPTH_WIDTH = 1024;

/**
 * A made-up depth map (PNG) drawn pixel by pixel in the browser: A = bike mask, an ellipse with a
 * soft edge; R = depth, near (bright) in the middle. The canvas stores premultiplied pixels, so
 * outside the mask (A = 0) the exported R is 0, not the radial depth, and it is quantised on the
 * soft edge: no test may rely on the background's depth.
 */
async function depthMap(height: number): Promise<Buffer> {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    const base64 = await page.evaluate(
      ({ width, height }) => {
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const context = canvas.getContext('2d');
        if (context) {
          const image = context.createImageData(width, height);
          for (let y = 0; y < height; y += 1) {
            for (let x = 0; x < width; x += 1) {
              const at = (y * width + x) * 4;
              const depth = Math.max(0, 1 - Math.hypot(x / width - 0.5, y / height - 0.55) / 0.6);
              // 1 at the ellipse's edge; the mask falls from 255 to 0 around it.
              const radius = Math.hypot((x / width - 0.5) / 0.38, (y / height - 0.55) / 0.3);
              const mask = Math.min(1, Math.max(0, (1.05 - radius) / 0.1));
              const value = Math.round(255 * depth);
              image.data.set([value, value, value, Math.round(255 * mask)], at);
            }
          }
          context.putImageData(image, 0, 0);
        }
        return canvas.toDataURL('image/png').split(',')[1] ?? '';
      },
      { width: DEPTH_WIDTH, height },
    );
    return Buffer.from(base64, 'base64');
  } finally {
    await browser.close();
  }
}

/**
 * Gives the seed model's photo a depth map, so the site shows it as a living photo, unless it has
 * one already. Call it after `seedModels`.
 */
export async function seedDepthMap(api: APIRequestContext): Promise<void> {
  const fleet = fleetResponseSchema.parse(await json(await api.get('/api/v1/fleet'), 'GET fleet'));
  const model = fleet.bikeModels.find((candidate) => candidate.name === SEED_MODELS.evo.name);
  if (!model) throw new Error('The seed model is not in the fleet.');
  const { data } = photoListResponseSchema.parse(
    await json(
      await api.get(`/api/v1/photos?ownerType=BIKE_MODEL&ownerId=${model.id}`),
      'GET photos',
    ),
  );
  const photo = data.find((candidate) => !candidate.hidden);
  if (!photo) throw new Error('The seed model has no photo.');
  if (photo.depthUrl !== null) return;
  if (photo.width === null || photo.height === null) {
    throw new Error("The seed model's photo has no size.");
  }
  // The photo's own ratio: a stack seeded earlier still has its 4:3 photo.
  const height = Math.round((DEPTH_WIDTH * photo.height) / photo.width);
  await json(
    await api.put(`/api/v1/photos/${photo.id}/depth`, {
      multipart: {
        file: {
          name: `${photo.id}.depth.png`,
          mimeType: 'image/png',
          buffer: await depthMap(height),
        },
      },
    }),
    'PUT depth map',
  );
}

/** The made-up guide the site's e2e reads, in the two languages it is published in. */
export const SEED_GUIDE = {
  /** Finds the guide again on a stack that already has it (the Vietnamese title). */
  findTitle: 'e2e cẩm nang',
  en: {
    title: 'e2e guide: riding in Da Nang',
    slug: 'e2e-guide',
    description: 'A made-up guide the site tests read.',
    alt: 'A red test photo',
    caption: 'A caption in English',
    intro: 'A day with the e2e Evo costs ',
    mapLabel: 'The e2e meeting point',
  },
  vi: {
    title: 'e2e cẩm nang',
    slug: 'e2e-cam-nang',
    description: 'Một cẩm nang giả cho các bài test của web.',
    alt: 'Ảnh đỏ để thử',
    caption: 'Chú thích tiếng Việt',
    intro: 'Một ngày thuê e2e Evo giá ',
    mapLabel: 'Điểm hẹn e2e',
  },
} as const;

/** Where the seed guide's map block points: a made-up spot by the Han river. */
const SEED_GUIDE_MAP = { lat: 16.0611, lng: 108.2277, zoom: 14 } as const;

/** The English-only guide with a video, for the tests of the player. */
export const SEED_MEDIA_GUIDE = {
  title: 'e2e media guide',
  slug: 'e2e-media',
  description: 'A made-up guide with a video.',
  intro: 'Watch the ride before you book.',
  videoId: 'dQw4w9WgXcQ',
  videoTitle: 'The e2e ride',
} as const;

type GuideLocale = 'en' | 'vi';
const GUIDE_LOCALES: readonly GuideLocale[] = ['vi', 'en'];

function guideBody(locale: GuideLocale, photoId: string, modelId: string): ArticleBody {
  const text = SEED_GUIDE[locale];
  return articleBodySchema.parse({
    type: 'doc',
    content: [
      {
        type: 'paragraph',
        content: [
          { type: 'text', text: text.intro },
          { type: 'shopValue', attrs: { key: 'MODEL_DAY', modelId } },
          { type: 'text', text: '.' },
        ],
      },
      { type: 'image', attrs: { photoId, alt: text.alt, caption: text.caption } },
      // Last, after the text the other tests read: the map and the chat buttons Lighthouse audits.
      { type: 'map', attrs: { ...SEED_GUIDE_MAP, label: text.mapLabel } },
      { type: 'chatButtons' },
    ],
  });
}

/** The id of the seed model's day price among the numbers an article can show. */
async function seedModelId(api: APIRequestContext): Promise<string> {
  const { data } = z
    .object({ data: z.array(shopValueChoiceSchema) })
    .parse(await json(await api.get('/api/v1/articles/shop-values'), 'GET shop values'));
  const choice = data.find(
    (candidate) =>
      candidate.ref.key === 'MODEL_DAY' && candidate.modelName === SEED_MODELS.evo.name,
  );
  if (!choice?.ref.modelId) throw new Error('The seed model has no day price to show.');
  return choice.ref.modelId;
}

async function guidePhotoId(api: APIRequestContext, article: Article): Promise<string> {
  for (const translation of article.translations) {
    const [photoId] = translation.body === null ? [] : bodyPhotoIds(translation.body);
    if (photoId) return photoId;
  }
  const fields = photoUploadFieldsSchema.parse({
    clientId: randomUUID(),
    ownerType: 'ARTICLE',
    kind: 'ARTICLE_IMAGE',
    ownerId: article.id,
    takenAt: '',
  });
  const photo = photoSchema.parse(
    await json(
      await api.post('/api/v1/photos', {
        multipart: {
          ...fields,
          takenAt: '',
          file: {
            name: `${fields.clientId}.jpg`,
            mimeType: 'image/jpeg',
            buffer: await redPhoto(),
          },
        },
      }),
      'POST article photo',
    ),
  );
  return photo.id;
}

/**
 * Makes the seed guide through the api as the owner would (draft, photo, both languages, publish),
 * and finishes whatever an earlier run left half done. The data stays in the stack's database.
 * Call it after `seedModels`: the guide shows the seed model's day price.
 */
export async function seedGuide(api: APIRequestContext): Promise<void> {
  const listed = z
    .object({ data: z.array(articleListItemSchema) })
    .parse(await json(await api.get('/api/v1/articles?kind=GUIDE'), 'GET articles'));
  const articleOf = async (response: Awaited<ReturnType<APIRequestContext['get']>>, what: string) =>
    articleSchema.parse(await json(response, what));
  // The Vietnamese title finds it fast; if someone edited that title in A2 (or removed the
  // Vietnamese tab), the seed slugs still do: a second article would collide on them (409).
  const seedSlugs: readonly string[] = [SEED_GUIDE.en.slug, SEED_GUIDE.vi.slug];
  let found = listed.data.find((item) => item.title === SEED_GUIDE.findTitle);
  if (!found) {
    for (const item of listed.data) {
      const candidate = await articleOf(
        await api.get(`/api/v1/articles/${item.id}`),
        'GET article',
      );
      if (candidate.translations.some((translation) => seedSlugs.includes(translation.slug))) {
        found = item;
        break;
      }
    }
  }

  let article = found
    ? await articleOf(await api.get(`/api/v1/articles/${found.id}`), 'GET article')
    : await articleOf(
        await api.post('/api/v1/articles', {
          data: createArticleRequestSchema.parse({
            target: { kind: 'GUIDE' },
            locale: 'vi',
            draft: {
              title: SEED_GUIDE.vi.title,
              slug: SEED_GUIDE.vi.slug,
              description: SEED_GUIDE.vi.description,
              body: EMPTY_ARTICLE_BODY,
            },
          }),
        }),
        'POST article',
      );

  const photoId = await guidePhotoId(api, article);
  const modelId = await seedModelId(api);
  for (const locale of GUIDE_LOCALES) {
    const text = SEED_GUIDE[locale];
    const existing = article.translations.find((translation) => translation.locale === locale);
    article = await articleOf(
      await api.put(`/api/v1/articles/${article.id}/translations/${locale}`, {
        data: saveTranslationRequestSchema.parse({
          baseRevision: existing?.revision ?? null,
          title: text.title,
          slug: text.slug,
          description: text.description,
          body: guideBody(locale, photoId, modelId),
        }),
      }),
      `PUT article ${locale}`,
    );
    const saved = article.translations.find((translation) => translation.locale === locale);
    if (saved && saved.status !== 'PUBLISHED') {
      article = await articleOf(
        await api.post(`/api/v1/articles/${article.id}/translations/${locale}/publish`, {
          data: publishRequestSchema.parse({ revision: saved.revision }),
        }),
        `POST publish ${locale}`,
      );
    }
  }
}

/**
 * Makes the English-only guide with one video (draft, publish), and finishes whatever an earlier
 * run left half done. It has no photo or price, so it needs nothing else seeded first.
 */
export async function seedMediaGuide(api: APIRequestContext): Promise<void> {
  const listed = z
    .object({ data: z.array(articleListItemSchema) })
    .parse(await json(await api.get('/api/v1/articles?kind=GUIDE'), 'GET articles'));
  const body = articleBodySchema.parse({
    type: 'doc',
    content: [
      { type: 'paragraph', content: [{ type: 'text', text: SEED_MEDIA_GUIDE.intro }] },
      {
        type: 'video',
        attrs: {
          provider: 'youtube',
          videoId: SEED_MEDIA_GUIDE.videoId,
          title: SEED_MEDIA_GUIDE.videoTitle,
        },
      },
    ],
  });
  const found = listed.data.find((item) => item.title === SEED_MEDIA_GUIDE.title);
  let article = articleSchema.parse(
    found
      ? await json(await api.get(`/api/v1/articles/${found.id}`), 'GET article')
      : await json(
          await api.post('/api/v1/articles', {
            data: createArticleRequestSchema.parse({
              target: { kind: 'GUIDE' },
              locale: 'en',
              draft: {
                title: SEED_MEDIA_GUIDE.title,
                slug: SEED_MEDIA_GUIDE.slug,
                description: SEED_MEDIA_GUIDE.description,
                body: EMPTY_ARTICLE_BODY,
              },
            }),
          }),
          'POST article',
        ),
  );
  const existing = article.translations.find((translation) => translation.locale === 'en');
  article = articleSchema.parse(
    await json(
      await api.put(`/api/v1/articles/${article.id}/translations/en`, {
        data: saveTranslationRequestSchema.parse({
          baseRevision: existing?.revision ?? null,
          title: SEED_MEDIA_GUIDE.title,
          slug: SEED_MEDIA_GUIDE.slug,
          description: SEED_MEDIA_GUIDE.description,
          body,
        }),
      }),
      'PUT article en',
    ),
  );
  const saved = article.translations.find((translation) => translation.locale === 'en');
  if (saved && saved.status !== 'PUBLISHED') {
    await json(
      await api.post(`/api/v1/articles/${article.id}/translations/en/publish`, {
        data: publishRequestSchema.parse({ revision: saved.revision }),
      }),
      'POST publish en',
    );
  }
}

/** One language of a seed page or model description: its words, and the body's paragraphs. */
interface SeedTranslation {
  locale: SiteLocale;
  title: string;
  description: string;
  body: ArticleBody;
}

const paragraph = (text: string) => ({ type: 'paragraph', content: [{ type: 'text', text }] });
const question = (text: string) => ({
  type: 'heading',
  attrs: { level: 2 },
  content: [{ type: 'text', text }],
});

/** The FAQ the site's e2e reads: three questions, each with its answer below it. */
export const SEED_FAQ = {
  questions: [
    { ask: 'Do I need a licence?', answer: 'Yes, bring your licence.' },
    { ask: 'Can I pay by card?', answer: 'Yes, we take cards at the shop.' },
    { ask: 'Is a helmet included?', answer: 'Yes, two helmets come with each bike.' },
  ],
} as const;
/** The About page exists in Vietnamese only, so the site shows it in that language alone. */
export const SEED_ABOUT_VI = 'Tiệm cho thuê xe máy ở Đà Nẵng, mở cửa mỗi ngày.';
export const SEED_TERMS_EN = 'The made-up terms of the e2e shop.';
export const SEED_MODEL_DESCRIPTION_EN = 'A made-up description of the e2e Evo.';

const seedPageTranslations: Record<Exclude<SitePage, 'CONTACT' | 'PRIVACY'>, SeedTranslation[]> = {
  FAQ: [
    {
      locale: 'en',
      title: 'e2e FAQ',
      description: 'Questions the site tests ask.',
      body: articleBodySchema.parse({
        type: 'doc',
        content: SEED_FAQ.questions.flatMap((item) => [question(item.ask), paragraph(item.answer)]),
      }),
    },
  ],
  ABOUT: [
    {
      locale: 'vi',
      title: 'e2e giới thiệu',
      description: 'Trang giới thiệu giả cho các bài test của web.',
      body: articleBodySchema.parse({ type: 'doc', content: [paragraph(SEED_ABOUT_VI)] }),
    },
  ],
  TERMS: [
    {
      locale: 'en',
      title: 'e2e terms',
      description: 'Made-up terms the site tests read.',
      body: articleBodySchema.parse({ type: 'doc', content: [paragraph(SEED_TERMS_EN)] }),
    },
  ],
};

/**
 * Writes and publishes the given languages of one page or model description, whether or not it has
 * an article yet (a page has at most one: a second one answers 409), and finishes what an earlier
 * run left half done.
 */
async function seedTarget(
  api: APIRequestContext,
  target: Extract<ArticleTarget, { kind: 'PAGE' | 'MODEL' }>,
  existingId: string | null,
  translations: readonly SeedTranslation[],
): Promise<void> {
  const articleOf = async (response: Awaited<ReturnType<APIRequestContext['get']>>, what: string) =>
    articleSchema.parse(await json(response, what));
  const [first] = translations;
  if (!first) return;
  let article = existingId
    ? await articleOf(await api.get(`/api/v1/articles/${existingId}`), 'GET article')
    : await articleOf(
        await api.post('/api/v1/articles', {
          data: createArticleRequestSchema.parse({
            target,
            locale: first.locale,
            draft: {
              title: first.title,
              slug: '',
              description: first.description,
              body: first.body,
            },
          }),
        }),
        'POST article',
      );
  for (const text of translations) {
    const existing = article.translations.find((entry) => entry.locale === text.locale);
    article = await articleOf(
      await api.put(`/api/v1/articles/${article.id}/translations/${text.locale}`, {
        data: saveTranslationRequestSchema.parse({
          baseRevision: existing?.revision ?? null,
          title: text.title,
          slug: '',
          description: text.description,
          body: text.body,
        }),
      }),
      `PUT article ${text.locale}`,
    );
    const saved = article.translations.find((entry) => entry.locale === text.locale);
    if (saved && saved.status !== 'PUBLISHED') {
      article = await articleOf(
        await api.post(`/api/v1/articles/${article.id}/translations/${text.locale}/publish`, {
          data: publishRequestSchema.parse({ revision: saved.revision }),
        }),
        `POST publish ${text.locale}`,
      );
    }
  }
}

/**
 * Makes the seed pages (FAQ in English with three questions, About in Vietnamese only, Terms in
 * English) and the seed model's English description through the api as the owner would. The
 * privacy page is left unwritten: the site shows its built-in text. Call it after `seedModels`.
 */
export async function seedPages(api: APIRequestContext): Promise<void> {
  const targets = articleTargetsSchema.parse(
    await json(await api.get('/api/v1/articles/targets'), 'GET article targets'),
  );
  for (const page of Object.keys(seedPageTranslations) as (keyof typeof seedPageTranslations)[]) {
    await seedTarget(
      api,
      { kind: 'PAGE', page },
      targets.pages.find((entry) => entry.page === page)?.articleId ?? null,
      seedPageTranslations[page],
    );
  }
  const model = targets.models.find((entry) => entry.name === SEED_MODELS.evo.name);
  if (!model) throw new Error('The seed model is not among the description targets.');
  await seedTarget(api, { kind: 'MODEL', modelId: model.modelId }, model.articleId, [
    {
      locale: 'en',
      title: '',
      description: 'About the e2e Evo.',
      body: articleBodySchema.parse({
        type: 'doc',
        content: [paragraph(SEED_MODEL_DESCRIPTION_EN)],
      }),
    },
  ]);
}
