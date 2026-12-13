import { randomUUID } from 'node:crypto';
import {
  bikeModelSchema,
  createBikeModelRequestSchema,
  createVehicleRequestSchema,
  type CreateBikeModelRequest,
  type TechnicalStatus,
} from '@motorent/contracts/fleet';
import { locationListResponseSchema, locationSchema } from '@motorent/contracts/locations';
import { photoUploadFieldsSchema } from '@motorent/contracts/photos';
import { publicBikeModelListSchema } from '@motorent/contracts/public-site';
import { chromium, type APIRequestContext } from '@playwright/test';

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
  const photo = missing.includes('evo') ? await redPhoto() : null;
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
