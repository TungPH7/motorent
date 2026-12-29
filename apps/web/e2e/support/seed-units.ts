import { randomUUID } from 'node:crypto';
import type { BikeColor } from '@motorent/contracts/bike-colors';
import {
  contractListResponseSchema,
  createContractRequestSchema,
  extendContractRequestSchema,
} from '@motorent/contracts/contracts';
import {
  createCustomerRequestSchema,
  createDriverRequestSchema,
  customerSchema,
  driverSchema,
} from '@motorent/contracts/customers';
import {
  bikeModelSchema,
  createBikeModelRequestSchema,
  fleetResponseSchema,
  type CreateBikeModelRequest,
  type Vehicle,
} from '@motorent/contracts/fleet';
import { addCalendarDays, shopDateOf, shopDayStart } from '@motorent/contracts/shop-time';
import type { APIRequestContext } from '@playwright/test';
import {
  json,
  locationId,
  photosOf,
  plainPhoto,
  postPhoto,
  postVehicle,
  putDepthMap,
  SEED_ODOMETER_KM,
  setPhotoColor,
} from './seed';

/**
 * A made-up model with four bikes to pick from. A manual one, so the api lists it after the other
 * seed models: the home page still starts with the Evo, then Lead.
 */
export const SEED_PICK_MODEL = {
  name: 'e2e Sirius',
  slug: 'e2e-sirius',
  type: 'MANUAL',
  licenseClass: 'A1',
  engineCc: 114,
  motorWatts: null,
  topSpeedKmh: 90,
  storageLiters: null,
  seatHeightMm: 775,
  weightKg: 96,
  rangeKm: null,
  dayVnd: 130_000,
  weekVnd: 750_000,
  monthVnd: 2_300_000,
  hourVnd: 30_000,
  depositVnd: 2_000_000,
  islandLandmark: null,
} satisfies CreateBikeModelRequest;

/** Its bikes: two free today, one rented until a day to come, one its guest has kept too long. */
export const SEED_PICK_BIKES = {
  red: { plate: '43E2E-000.04', color: 'RED', modelYear: 2025 },
  /** No photo shows this colour. */
  blue: { plate: '43E2E-000.05', color: 'BLUE', modelYear: 2024 },
  rented: { plate: '43E2E-000.06', color: 'WHITE', modelYear: 2024 },
  overdue: { plate: '43E2E-000.07', color: 'BLACK', modelYear: 2023 },
} as const satisfies Record<string, { plate: string; color: BikeColor; modelYear: number }>;

/** The paint of each photo. The red one, the cover, has a depth map: the model's shape. */
const PHOTO_PAINTS = [
  ['RED', '#c0111f'],
  ['WHITE', '#e4e4e7'],
  ['BLACK', '#3f3f46'],
] as const satisfies readonly (readonly [BikeColor, string])[];

/** Shop days from today: when the rented bikes were picked up, and are due back. */
const PICKED_UP_DAY = -3;
export const RENTED_UNTIL_DAY = 5;
const OVERDUE_SINCE_DAY = -1;

/** A shop date, `days` from today: "2027-01-03". */
export const shopDateIn = (days: number): string => addCalendarDays(shopDateOf(new Date()), days);
/** The start of that day, as the api takes a time. */
const shopDay = (days: number): string => shopDayStart(shopDateIn(days)).toISOString();

/** A shop date as the English site writes it: "3 January", "3 Jan". */
export const writtenDate = (date: string, month: 'long' | 'short' = 'long'): string =>
  new Intl.DateTimeFormat('en-GB', { day: 'numeric', month, timeZone: 'UTC' }).format(
    new Date(date),
  );

async function pickModelId(
  api: APIRequestContext,
  models: readonly { id: string; slug: string }[],
): Promise<string> {
  const found = models.find(({ slug }) => slug === SEED_PICK_MODEL.slug);
  if (found) return found.id;
  const response = await api.post('/api/v1/bike-models', {
    data: createBikeModelRequestSchema.parse(SEED_PICK_MODEL),
  });
  return bikeModelSchema.parse(await json(response, 'POST bike model to pick from')).id;
}

async function seedPickPhotos(api: APIRequestContext, modelId: string): Promise<void> {
  const photos = await photosOf(api, 'BIKE_MODEL', modelId);
  for (const [color, paint] of PHOTO_PAINTS) {
    if (photos.some((photo) => photo.color === color && !photo.hidden)) continue;
    const photo = await postPhoto(
      api,
      { ownerType: 'BIKE_MODEL', kind: 'BIKE_MODEL', ownerId: modelId },
      { buffer: await plainPhoto(paint), format: 'jpg' },
      `POST photo ${color}`,
    );
    if (color === 'RED') await putDepthMap(api, photo);
    await setPhotoColor(api, photo.id, color);
  }
}

/** A made-up guest with a passport and a licence, as a contract needs. */
async function postGuest(api: APIRequestContext) {
  const customer = customerSchema.parse(
    await json(
      await api.post('/api/v1/customers', {
        data: createCustomerRequestSchema.parse({
          fullName: 'e2e guest',
          phone: '+84 905 000 333',
          phoneHasWhatsApp: false,
          nationality: null,
          documentType: 'PASSPORT',
          documentNumber: `E2E${randomUUID().slice(0, 8)}`,
          hotel: '',
          emergencyContact: '',
        }),
      }),
      'POST customer',
    ),
  );
  const driver = driverSchema.parse(
    await json(
      await api.post(`/api/v1/customers/${customer.id}/drivers`, {
        data: createDriverRequestSchema.parse({
          fullName: customer.fullName,
          licenseClass: 'A1',
          licenseNumber: 'E2E-1',
          licenseIssuedOn: '2020-01-15',
        }),
      }),
      'POST driver',
    ),
  );
  return { customerId: customer.id, driverId: driver.id };
}

/** Nothing is paid, so the made-up rentals leave the shop's revenue alone; the api wants a reason. */
const UNPAID = {
  adjustmentReason: 'e2e',
  payment: { rentVnd: 0, method: 'CASH', foreignCash: null },
  note: '',
  acknowledgeConflicts: true,
} as const;

/**
 * Hands the bike to a guest until `returnAt`. On a stack seeded some days ago a guest has it: one who
 * was to bring it back before a day still to come keeps it until then.
 */
async function rentOut(api: APIRequestContext, bike: Vehicle, returnAt: string): Promise<void> {
  const { data } = contractListResponseSchema.parse(
    await json(await api.get(`/api/v1/contracts?vehicleId=${bike.id}`), 'GET contracts'),
  );
  const [active] = data;
  if (active) {
    const wanted = Date.parse(returnAt);
    if (wanted < Date.now() || Date.parse(active.returnAt) >= wanted) return;
    await json(
      await api.post(`/api/v1/contracts/${active.id}/extensions`, {
        data: extendContractRequestSchema.parse({
          ...UNPAID,
          requestId: randomUUID(),
          newReturnAt: returnAt,
          paperExtraVnd: 0,
        }),
      }),
      `POST extension ${bike.plate}`,
    );
    return;
  }
  const { customerId, driverId } = await postGuest(api);
  await json(
    await api.post('/api/v1/contracts', {
      data: createContractRequestSchema.parse({
        ...UNPAID,
        requestId: randomUUID(),
        holdId: null,
        paperNumber: `e2e ${randomUUID().slice(0, 8)}`,
        customerId,
        driverIds: [driverId],
        vehicleId: bike.id,
        pickupAt: shopDay(PICKED_UP_DAY),
        returnAt,
        delivery: null,
        paperRentVnd: 0,
        paperDeliveryFeeVnd: 0,
        deposit: { amountVnd: 0, method: 'CASH' },
        itemsGiven: { helmets: 2, raincoats: 0, registrationCopy: true },
        pickupOdometerKm: SEED_ODOMETER_KM,
        fuelPercent: 100,
        unlicensedAcknowledged: false,
      }),
    }),
    `POST contract ${bike.plate}`,
  );
}

/**
 * Makes the model to pick from through the api as the owner would, leaving out what an earlier run
 * made. The red bike comes last: a page that names it has the photos, the other bikes and their
 * rentals too. Gives the shop date the rented bike is due back.
 */
export async function seedPickModel(api: APIRequestContext): Promise<string> {
  const dueBack = shopDateIn(RENTED_UNTIL_DAY);
  const fleet = fleetResponseSchema.parse(await json(await api.get('/api/v1/fleet'), 'GET fleet'));
  const bikeModelId = await pickModelId(api, fleet.bikeModels);
  await seedPickPhotos(api, bikeModelId);

  const location = await locationId(api);
  const bikeOf = async (key: keyof typeof SEED_PICK_BIKES): Promise<Vehicle> => {
    const bike = SEED_PICK_BIKES[key];
    return (
      fleet.vehicles.find(({ plate }) => plate === bike.plate) ??
      (await postVehicle(api, { ...bike, bikeModelId, technicalStatus: 'AVAILABLE' }, location))
    );
  };
  await rentOut(api, await bikeOf('rented'), shopDayStart(dueBack).toISOString());
  await rentOut(api, await bikeOf('overdue'), shopDay(OVERDUE_SINCE_DAY));
  await bikeOf('blue');
  await bikeOf('red');
  return dueBack;
}
