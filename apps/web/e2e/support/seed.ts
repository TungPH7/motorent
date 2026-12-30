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
  guideDetailsSchema,
  publishRequestSchema,
  saveTranslationRequestSchema,
  articleTargetsSchema,
  type Article,
  type ArticleTarget,
  type GuideTopic,
  type SitePage,
} from '@motorent/contracts/articles';
import type { BikeColor } from '@motorent/contracts/bike-colors';
import {
  bikeModelSchema,
  createBikeModelRequestSchema,
  createVehicleRequestSchema,
  fleetResponseSchema,
  updateBikeModelRequestSchema,
  vehicleSchema,
  type BikeModel,
  type CreateBikeModelRequest,
  type TechnicalStatus,
  type UpdateBikeModelRequest,
  type Vehicle,
} from '@motorent/contracts/fleet';
import { locationListResponseSchema, locationSchema } from '@motorent/contracts/locations';
import {
  photoColorRequestSchema,
  photoListResponseSchema,
  photoSchema,
  photoUploadFieldsSchema,
  SHOP_PHOTO_OWNER_ID,
  type Photo,
  type PhotoKind,
  type PhotoOwnerType,
} from '@motorent/contracts/photos';
import { publicBikeModelListSchema, publicSiteSchema } from '@motorent/contracts/public-site';
import type { SiteLocale } from '@motorent/contracts/locales';
import { shopValueChoiceSchema } from '@motorent/contracts/shop-values';
import { chromium, type APIRequestContext, type Page } from '@playwright/test';
import { z } from 'zod';

/**
 * Two made-up models the site's e2e reads, both with a photo. An electric one with a bike ready
 * today: its photo has a depth map and it stands on a made-up island picture at the Dragon Bridge,
 * the home page's first island (a living photo). A scooter whose two bikes, a red and a green one,
 * are in maintenance, each colour with its photo, with no depth map, island picture or landmark: a
 * card on the CSS sky. Cheaper than any model A2's e2e
 * makes (150 000 a day), so both are among the home page's first six; the electric Evo first. A
 * third, with several bikes to pick from, is in seed-units.ts.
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
    islandLandmark: 'DRAGON_BRIDGE',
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

type SeedKey = keyof typeof SEED_MODELS;
const SEED_KEYS = Object.keys(SEED_MODELS) as SeedKey[];

/** The seed bikes' made-up plates: each model's red one, and Lead's green one. */
export const SEED_PLATES = {
  evo: '43E2E-000.01',
  lead: '43E2E-000.02',
  leadGreen: '43E2E-000.03',
} as const;

/** Whether each model's bikes can be rented today. */
const SEED_STATUS: Record<SeedKey, TechnicalStatus> = {
  evo: 'AVAILABLE',
  lead: 'IN_MAINTENANCE',
};

/** What a seed bike has on its odometer. */
export const SEED_ODOMETER_KM = 1_200;

/** Adds one bike to the fleet, as A2's form does. */
export async function postVehicle(
  api: APIRequestContext,
  bike: {
    plate: string;
    bikeModelId: string;
    color: BikeColor;
    technicalStatus: TechnicalStatus;
    modelYear?: number;
  },
  location: string,
): Promise<Vehicle> {
  return vehicleSchema.parse(
    await json(
      await api.post('/api/v1/vehicles', {
        data: createVehicleRequestSchema.parse({
          modelYear: null,
          ...bike,
          locationId: location,
          purchasedOn: '2026-01-15',
          purchaseCondition: 'NEW',
          warrantyUntil: null,
          odometerKm: SEED_ODOMETER_KM,
        }),
      }),
      `POST vehicle ${bike.plate}`,
    ),
  );
}

/** The red photo's size (Lead's photo, the guide's picture): a phone photo's 4:3. */
const PHOTO_WIDTH = 1600;
const PHOTO_HEIGHT = 1200;

/** The body of an answer, or an error that says what was asked and what came back. */
export async function json(
  response: Awaited<ReturnType<APIRequestContext['get']>>,
  what: string,
): Promise<unknown> {
  if (!response.ok()) {
    throw new Error(`${what} failed: ${response.status()} ${await response.text()}`);
  }
  return response.json();
}

/** Draws in a blank page of a browser of its own, closed after (no picture file is committed). */
async function inBlankPage<T>(draw: (page: Page) => Promise<T>): Promise<T> {
  const browser = await chromium.launch();
  try {
    return await draw(await browser.newPage());
  } finally {
    await browser.close();
  }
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
function stripedPhoto(): Promise<Buffer> {
  return inBlankPage(async (page) => {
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
  });
}

/** A plain JPEG drawn by the browser's canvas (no person or place in it), as A2's e2e makes one. */
export function plainPhoto(paint: string): Promise<Buffer> {
  return inBlankPage(async (page) => {
    const base64 = await page.evaluate(
      ({ width, height, paint }) => {
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const context = canvas.getContext('2d');
        if (context) {
          context.fillStyle = paint;
          context.fillRect(0, 0, width, height);
          context.fillStyle = '#18181b';
          context.fillRect(width * 0.2, height * 0.55, width * 0.6, height * 0.12);
        }
        return canvas.toDataURL('image/jpeg', 0.8).split(',')[1] ?? '';
      },
      { width: PHOTO_WIDTH, height: PHOTO_HEIGHT, paint },
    );
    return Buffer.from(base64, 'base64');
  });
}

/** The red one: Lead's cover, the guide's picture. */
const redPhoto = (): Promise<Buffer> => plainPhoto('#c0111f');

/**
 * A made-up hero picture (JPEG, no person or place in it): a sky fading down to sand, a sun high
 * at one end, a dark hill low at the other and a red block. Nothing in it is symmetric, so a source
 * swapped, mirrored or cropped otherwise shows.
 */
function heroPicture(width: number, height: number): Promise<Buffer> {
  return inBlankPage(async (page) => {
    const base64 = await page.evaluate(
      ({ width, height }) => {
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const context = canvas.getContext('2d');
        if (context) {
          const sky = context.createLinearGradient(0, 0, 0, height);
          sky.addColorStop(0, '#4f9fd8');
          sky.addColorStop(1, '#f6d9a8');
          context.fillStyle = sky;
          context.fillRect(0, 0, width, height);
          context.fillStyle = '#ffe08a';
          context.beginPath();
          context.arc(width * 0.78, height * 0.22, Math.min(width, height) * 0.1, 0, 2 * Math.PI);
          context.fill();
          context.fillStyle = '#2f4a3a';
          context.beginPath();
          context.moveTo(0, height);
          context.lineTo(0, height * 0.55);
          context.quadraticCurveTo(width * 0.3, height * 0.45, width * 0.6, height);
          context.closePath();
          context.fill();
          context.fillStyle = '#c0111f';
          context.fillRect(width * 0.62, height * 0.7, width * 0.18, height * 0.12);
        }
        return canvas.toDataURL('image/jpeg', 0.8).split(',')[1] ?? '';
      },
      { width, height },
    );
    return Buffer.from(base64, 'base64');
  });
}

/** An island picture's size: the island frame's 164:125 at the long edge A2 keeps. */
const ISLAND_WIDTH = 1600;
const ISLAND_HEIGHT = 1220;
/** Where the bike stands, from the top: the site draws its wheels 30 % above the bottom edge. */
const ISLAND_GROUND = 0.7;

/**
 * A made-up island cut out on a transparent PNG, as the owner's AI islands are (spec §5.8, Task
 * 5x): a rock narrowing to a point under a green top at 70 % of the height, where the bike
 * stands, and a few cloud puffs. Nothing else is drawn: the site's own sky shows through.
 */
function islandPicture(): Promise<Buffer> {
  return inBlankPage(async (page) => {
    const base64 = await page.evaluate(
      ({ width, height, ground }) => {
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const context = canvas.getContext('2d');
        if (context) {
          const oval = (x: number, y: number, rx: number, ry: number, colour: string) => {
            context.beginPath();
            context.ellipse(x * width, y * height, rx * width, ry * height, 0, 0, 2 * Math.PI);
            context.fillStyle = colour;
            context.fill();
          };
          context.fillStyle = '#7a5a3c';
          context.beginPath();
          context.moveTo(width * 0.15, height * ground);
          context.lineTo(width * 0.85, height * ground);
          context.lineTo(width * 0.5, height * 0.99);
          context.closePath();
          context.fill();
          oval(0.5, ground, 0.36, 0.07, '#4f9a5a');
          oval(0.16, 0.8, 0.1, 0.04, '#ffffff');
          oval(0.84, 0.82, 0.12, 0.045, '#ffffff');
          oval(0.2, 0.22, 0.09, 0.035, '#ffffff');
        }
        return canvas.toDataURL('image/png').split(',')[1] ?? '';
      },
      { width: ISLAND_WIDTH, height: ISLAND_HEIGHT, ground: ISLAND_GROUND },
    );
    return Buffer.from(base64, 'base64');
  });
}

/** A picture to upload: its bytes and its format. */
interface Picture {
  buffer: Buffer;
  format: 'jpg' | 'png';
}

const MIME_TYPES: Record<Picture['format'], string> = { jpg: 'image/jpeg', png: 'image/png' };

/** Uploads a picture as A2's queue does, under a new phone id. */
export async function postPhoto(
  api: APIRequestContext,
  owner: { ownerType: PhotoOwnerType; kind: PhotoKind; ownerId: string },
  picture: Picture,
  what: string,
): Promise<Photo> {
  const fields = photoUploadFieldsSchema.parse({ clientId: randomUUID(), ...owner, takenAt: '' });
  return photoSchema.parse(
    await json(
      await api.post('/api/v1/photos', {
        multipart: {
          ...fields,
          takenAt: '',
          file: {
            name: `${fields.clientId}.${picture.format}`,
            mimeType: MIME_TYPES[picture.format],
            buffer: picture.buffer,
          },
        },
      }),
      what,
    ),
  );
}

/** The photos of one owner (a model, the shop), as A2 lists them. */
export async function photosOf(
  api: APIRequestContext,
  ownerType: PhotoOwnerType,
  ownerId: string,
): Promise<Photo[]> {
  const { data } = photoListResponseSchema.parse(
    await json(
      await api.get(`/api/v1/photos?ownerType=${ownerType}&ownerId=${ownerId}`),
      'GET photos',
    ),
  );
  return data;
}

/** The live (not hidden) photo of this kind among an owner's photos, if any. */
const livePhoto = (photos: readonly Photo[], kind: PhotoKind): Photo | undefined =>
  photos.find((photo) => photo.kind === kind && !photo.hidden);

/** The first location in use, or one made for the tests on a stack that has none. */
export async function locationId(api: APIRequestContext): Promise<string> {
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
 * Makes the seed models through the api as the owner would (model, bike), skipping a model whose
 * slug the public api already lists. Their pictures come after (`seedModelPhotos`, `seedIslands`).
 * The data stays in the stack's database.
 */
export async function seedModels(api: APIRequestContext): Promise<void> {
  const listed = publicBikeModelListSchema.parse(
    await json(await api.get('/api/v1/public/bike-models'), 'GET public bike models'),
  );
  const missing = SEED_KEYS.filter(
    (key) => !listed.data.some((model) => model.slug === SEED_MODELS[key].slug),
  );
  if (missing.length === 0) return;

  const location = await locationId(api);
  for (const key of missing) {
    const model = bikeModelSchema.parse(
      await json(
        await api.post('/api/v1/bike-models', {
          data: createBikeModelRequestSchema.parse(SEED_MODELS[key]),
        }),
        `POST bike model ${key}`,
      ),
    );
    await postVehicle(
      api,
      {
        plate: SEED_PLATES[key],
        bikeModelId: model.id,
        color: 'RED',
        technicalStatus: SEED_STATUS[key],
      },
      location,
    );
  }
}

/** The seed models as the owner's fleet lists them, with their ids. */
async function fleetSeedModels(api: APIRequestContext): Promise<Record<SeedKey, BikeModel>> {
  const fleet = fleetResponseSchema.parse(await json(await api.get('/api/v1/fleet'), 'GET fleet'));
  const find = (key: SeedKey): BikeModel => {
    const model = fleet.bikeModels.find((candidate) => candidate.slug === SEED_MODELS[key].slug);
    if (!model) throw new Error(`The seed model ${key} is not in the fleet.`);
    return model;
  };
  return { evo: find('evo'), lead: find('lead') };
}

/** Each seed model's photo: Evo's soft stripes (3:2), Lead's plain red picture (4:3). */
const SEED_PHOTOS: Record<SeedKey, () => Promise<Buffer>> = { evo: stripedPhoto, lead: redPhoto };

/**
 * Gives each seed model its photo, unless it has one on the site: the island section lists only
 * models with a photo, so Lead needs one too. Call it after `seedModels`.
 */
export async function seedModelPhotos(api: APIRequestContext): Promise<void> {
  const models = await fleetSeedModels(api);
  for (const key of SEED_KEYS) {
    const { id } = models[key];
    if (livePhoto(await photosOf(api, 'BIKE_MODEL', id), 'BIKE_MODEL')) continue;
    await postPhoto(
      api,
      { ownerType: 'BIKE_MODEL', kind: 'BIKE_MODEL', ownerId: id },
      { buffer: await SEED_PHOTOS[key](), format: 'jpg' },
      `POST photo ${key}`,
    );
  }
}

/** Says which colour a model photo shows, as A2's photo screen does. */
export async function setPhotoColor(
  api: APIRequestContext,
  photoId: string,
  color: BikeColor,
): Promise<void> {
  await json(
    await api.put(`/api/v1/photos/${photoId}/color`, {
      data: photoColorRequestSchema.parse({ color }),
    }),
    `PUT photo color ${color}`,
  );
}

/**
 * Gives Lead its second bike, the green one, unless the fleet has it (a stack seeded earlier may
 * not): its cover says it shows the red bike, and the green one has a photo of its own. The bike
 * comes last, so a page that names it has its photo too. Call it after `seedModelPhotos`.
 */
export async function seedGreenLead(api: APIRequestContext): Promise<void> {
  const fleet = fleetResponseSchema.parse(await json(await api.get('/api/v1/fleet'), 'GET fleet'));
  if (fleet.vehicles.some(({ plate }) => plate === SEED_PLATES.leadGreen)) return;

  const { lead } = await fleetSeedModels(api);
  const photos = await photosOf(api, 'BIKE_MODEL', lead.id);
  const cover = livePhoto(photos, 'BIKE_MODEL');
  if (!cover) throw new Error('The seed model Lead has no photo.');
  if (!photos.some(({ color, hidden }) => color === 'GREEN' && !hidden)) {
    await setPhotoColor(api, cover.id, 'RED');
    const green = await postPhoto(
      api,
      { ownerType: 'BIKE_MODEL', kind: 'BIKE_MODEL', ownerId: lead.id },
      { buffer: await plainPhoto('#1f6b4a'), format: 'jpg' },
      'POST photo green Lead',
    );
    await setPhotoColor(api, green.id, 'GREEN');
  }
  await postVehicle(
    api,
    {
      plate: SEED_PLATES.leadGreen,
      bikeModelId: lead.id,
      color: 'GREEN',
      technicalStatus: SEED_STATUS.lead,
    },
    await locationId(api),
  );
}

/** The depth map's long edge, as A2's maker makes it; its height follows the photo's ratio. */
const DEPTH_WIDTH = 1024;

/**
 * A made-up depth map (PNG) drawn pixel by pixel in the browser: A = bike mask, an ellipse with a
 * soft edge; R = depth, near (bright) in the middle. The canvas stores premultiplied pixels, so
 * outside the mask (A = 0) the exported R is 0, not the radial depth, and it is quantised on the
 * soft edge: no test may rely on the background's depth.
 */
function depthMap(height: number): Promise<Buffer> {
  return inBlankPage(async (page) => {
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
  });
}

/**
 * Gives the Evo's photo a depth map, so the site shows it as a living photo, unless it has one
 * already. Lead's photo gets none: it stands on its island as a card. Call it after
 * `seedModelPhotos`.
 */
export async function seedDepthMap(api: APIRequestContext): Promise<void> {
  const { evo } = await fleetSeedModels(api);
  // The model photo, not the island picture the same model owns.
  const photo = livePhoto(await photosOf(api, 'BIKE_MODEL', evo.id), 'BIKE_MODEL');
  if (!photo) throw new Error('The seed model has no photo.');
  await putDepthMap(api, photo);
}

/** Gives a model photo its made-up depth map, unless it has one. */
export async function putDepthMap(api: APIRequestContext, photo: Photo): Promise<void> {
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

/** The home hero's two pictures, at the sizes A2 keeps: wide for a desktop, tall for a phone. */
const SEED_HERO = [
  { kind: 'HOME_HERO_WIDE', width: 2400, height: 1350 },
  { kind: 'HOME_HERO_TALL', width: 1200, height: 1500 },
] as const satisfies readonly { kind: PhotoKind; width: number; height: number }[];

/**
 * Gives the home page its two hero pictures, each unless the shop has one on the site already (A2's
 * e2e, run before on the same stack, takes its own off again). They stay in the stack's bucket.
 */
export async function seedHomeHero(api: APIRequestContext): Promise<void> {
  const photos = await photosOf(api, 'SHOP', SHOP_PHOTO_OWNER_ID);
  for (const { kind, width, height } of SEED_HERO) {
    if (livePhoto(photos, kind)) continue;
    await postPhoto(
      api,
      { ownerType: 'SHOP', kind, ownerId: SHOP_PHOTO_OWNER_ID },
      { buffer: await heroPicture(width, height), format: 'jpg' },
      `POST ${kind}`,
    );
  }
}

/** A model's fields as A2's form sends them back (a full replacement), from the fleet's copy. */
function updateOf(model: BikeModel): Record<string, unknown> {
  const fields = Object.keys(
    updateBikeModelRequestSchema.shape,
  ) as (keyof UpdateBikeModelRequest)[];
  return Object.fromEntries(fields.map((field) => [field, model[field]]));
}

/**
 * Sets each seed model's landmark (on a stack seeded before islands existed) and gives the Evo its
 * island picture, a transparent PNG, unless it has one. Lead keeps neither: it stands on the CSS
 * sky with no landmark. Call it after `seedModels`.
 */
export async function seedIslands(api: APIRequestContext): Promise<void> {
  const models = await fleetSeedModels(api);
  for (const key of SEED_KEYS) {
    const model = models[key];
    const islandLandmark = SEED_MODELS[key].islandLandmark;
    if (model.islandLandmark === islandLandmark) continue;
    await json(
      await api.patch(`/api/v1/bike-models/${model.id}`, {
        data: updateBikeModelRequestSchema.parse({ ...updateOf(model), islandLandmark }),
      }),
      `PATCH bike model ${key}`,
    );
  }
  if (livePhoto(await photosOf(api, 'BIKE_MODEL', models.evo.id), 'BIKE_ISLAND')) return;
  await postPhoto(
    api,
    { ownerType: 'BIKE_MODEL', kind: 'BIKE_ISLAND', ownerId: models.evo.id },
    { buffer: await islandPicture(), format: 'png' },
    'POST island picture',
  );
}

/** A picture's file name, the last part of its address: the site's paths to it carry it. */
export function fileName(url: string): string {
  return new URL(url).pathname.split('/').at(-1) ?? '';
}

/**
 * The file names the home page shows once the site has caught up with the seed: both hero
 * pictures, the Evo's island picture and Lead's photo. Call it after the seeds.
 */
export async function homePictureFiles(api: APIRequestContext): Promise<string[]> {
  const site = publicSiteSchema.parse(
    await json(await api.get('/api/v1/public/site'), 'GET public site'),
  );
  const { data } = publicBikeModelListSchema.parse(
    await json(await api.get('/api/v1/public/bike-models'), 'GET public bike models'),
  );
  const listed = (key: SeedKey) => data.find((model) => model.slug === SEED_MODELS[key].slug);
  const urls = [
    site.homeHero.wide?.url,
    site.homeHero.tall?.url,
    listed('evo')?.island?.url,
    listed('lead')?.photos[0]?.url,
  ];
  return urls.map((url) => {
    if (url === undefined) throw new Error('A seed picture of the home page is not public.');
    return fileName(url);
  });
}

/** Files a seed guide under a topic, with no author named. */
async function setTopic(
  api: APIRequestContext,
  articleId: string,
  topic: GuideTopic,
): Promise<void> {
  await json(
    await api.put(`/api/v1/articles/${articleId}/guide`, {
      data: guideDetailsSchema.parse({ topic, authorName: '' }),
    }),
    'PUT article guide',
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
    sections: ['The e2e route', 'Before you go'],
    stops: [
      { name: 'The first stop', text: 'Turn left at the e2e gate.' },
      { name: 'The second stop', text: 'Park in the shade.' },
    ],
  },
  vi: {
    title: 'e2e cẩm nang',
    slug: 'e2e-cam-nang',
    description: 'Một cẩm nang giả cho các bài test của web.',
    alt: 'Ảnh đỏ để thử',
    caption: 'Chú thích tiếng Việt',
    intro: 'Một ngày thuê e2e Evo giá ',
    mapLabel: 'Điểm hẹn e2e',
    sections: ['Lộ trình e2e', 'Trước khi đi'],
    stops: [
      { name: 'Điểm đầu', text: 'Rẽ trái ở cổng e2e.' },
      { name: 'Điểm hai', text: 'Đỗ xe chỗ mát.' },
    ],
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

/** The English-only guide of words alone, about another topic: a page of colour on the front page. */
export const SEED_LAW_GUIDE = {
  title: 'e2e law guide',
  slug: 'e2e-law',
  description: 'A made-up guide about the rules.',
  intro: 'Wear a helmet on every ride.',
} as const;

type GuideLocale = 'en' | 'vi';
const GUIDE_LOCALES: readonly GuideLocale[] = ['vi', 'en'];

/** A numbered list as the shop writes a route: each stop starts with its name in bold. */
const guideRoad = (stops: readonly { name: string; text: string }[]) => ({
  type: 'orderedList',
  attrs: { start: 1 },
  content: stops.map(({ name, text }) => ({
    type: 'listItem',
    content: [
      {
        type: 'paragraph',
        content: [
          { type: 'text', text: `${name}.`, marks: [{ type: 'bold' }] },
          { type: 'text', text: ` ${text}` },
        ],
      },
    ],
  })),
});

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
      ...text.sections.flatMap((title, index) => [
        { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: title }] },
        ...(index === 0 ? [guideRoad(text.stops)] : []),
      ]),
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
  const photo = await postPhoto(
    api,
    { ownerType: 'ARTICLE', kind: 'ARTICLE_IMAGE', ownerId: article.id },
    { buffer: await redPhoto(), format: 'jpg' },
    'POST article photo',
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

  // A guide cannot go on the web without a topic.
  await setTopic(api, article.id, 'ROAD_TRIPS');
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

/** The English-only guide with one video. */
export async function seedMediaGuide(api: APIRequestContext): Promise<void> {
  await seedEnglishGuide(api, SEED_MEDIA_GUIDE, 'ROAD_TRIPS', [
    {
      type: 'video',
      attrs: {
        provider: 'youtube',
        videoId: SEED_MEDIA_GUIDE.videoId,
        title: SEED_MEDIA_GUIDE.videoTitle,
      },
    },
  ]);
}

/**
 * The English-only guide without a photo. Call it before the other two: the home page shows the
 * three newest guides, and with exactly three English ones this one, the oldest, stands last.
 */
export async function seedLawGuide(api: APIRequestContext): Promise<void> {
  await seedEnglishGuide(api, SEED_LAW_GUIDE, 'LICENCE_LAW', []);
}

interface EnglishGuide {
  title: string;
  slug: string;
  description: string;
  intro: string;
}

/**
 * Makes an English-only guide (draft, publish), and finishes whatever an earlier run left half done.
 * It has no photo or price, so it needs nothing else seeded first.
 */
async function seedEnglishGuide(
  api: APIRequestContext,
  { title, slug, description, intro }: EnglishGuide,
  topic: GuideTopic,
  blocks: readonly unknown[],
): Promise<void> {
  const listed = z
    .object({ data: z.array(articleListItemSchema) })
    .parse(await json(await api.get('/api/v1/articles?kind=GUIDE'), 'GET articles'));
  const body = articleBodySchema.parse({
    type: 'doc',
    content: [{ type: 'paragraph', content: [{ type: 'text', text: intro }] }, ...blocks],
  });
  const found = listed.data.find((item) => item.title === title);
  let article = articleSchema.parse(
    found
      ? await json(await api.get(`/api/v1/articles/${found.id}`), 'GET article')
      : await json(
          await api.post('/api/v1/articles', {
            data: createArticleRequestSchema.parse({
              target: { kind: 'GUIDE' },
              locale: 'en',
              draft: { title, slug, description, body: EMPTY_ARTICLE_BODY },
            }),
          }),
          'POST article',
        ),
  );
  await setTopic(api, article.id, topic);
  const existing = article.translations.find((translation) => translation.locale === 'en');
  article = articleSchema.parse(
    await json(
      await api.put(`/api/v1/articles/${article.id}/translations/en`, {
        data: saveTranslationRequestSchema.parse({
          baseRevision: existing?.revision ?? null,
          title,
          slug,
          description,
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
const heading = (level: 2 | 3) => (text: string) => ({
  type: 'heading',
  attrs: { level },
  content: [{ type: 'text', text }],
});
const group = heading(2);
const question = heading(3);

/** The FAQ the site's e2e reads: three questions in two groups, each with its answer below it. */
export const SEED_FAQ = {
  groups: ['Before you ride', 'With the bike'],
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
        content: SEED_FAQ.questions.flatMap((item, index) => [
          // The first question opens the first group, the last one has the second to itself.
          ...(index === 0 ? [group(SEED_FAQ.groups[0])] : []),
          ...(index === SEED_FAQ.questions.length - 1 ? [group(SEED_FAQ.groups[1])] : []),
          question(item.ask),
          paragraph(item.answer),
        ]),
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
