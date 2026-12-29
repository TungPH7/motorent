import { z } from 'zod';
import { bikeColorSchema } from './bike-colors.js';
import { calendarDateSchema, timestampSchema } from './dates.js';
import { entityIdSchema } from './ids.js';
import { vndSchema } from './money.js';
import { shopDateOf } from './shop-time.js';
import { slugSchema } from './slug.js';

export const VEHICLE_TYPES = ['ELECTRIC', 'SCOOTER', 'MANUAL'] as const;
export type VehicleType = (typeof VEHICLE_TYPES)[number];
export const vehicleTypeSchema = z.enum(VEHICLE_TYPES);

/** Licence needed to ride the model under Vietnamese law (spec §6.3.1). */
export const LICENSE_CLASSES = ['NONE', 'A1', 'A'] as const;
export type LicenseClass = (typeof LICENSE_CLASSES)[number];
export const licenseClassSchema = z.enum(LICENSE_CLASSES);

/** Whether a vehicle can be rented out at all; rental status comes from the calendar, not from here. */
export const TECHNICAL_STATUSES = ['AVAILABLE', 'IN_MAINTENANCE'] as const;
export type TechnicalStatus = (typeof TECHNICAL_STATUSES)[number];
export const technicalStatusSchema = z.enum(TECHNICAL_STATUSES);

export const PURCHASE_CONDITIONS = ['NEW', 'USED'] as const;
export type PurchaseCondition = (typeof PURCHASE_CONDITIONS)[number];
export const purchaseConditionSchema = z.enum(PURCHASE_CONDITIONS);

/** Upper bounds that catch typos (an extra zero), not real limits of a bike. */
export const SPEC_LIMITS = {
  engineCc: 2_000,
  motorWatts: 20_000,
  topSpeedKmh: 300,
  storageLiters: 200,
  seatHeightMm: 1_500,
  weightKg: 500,
  rangeKm: 1_000,
  odometerKm: 999_999,
} as const;

// Letters, digits, '.', '-' and spaces, 4–15 characters, at least one digit ("43B1-234.56").
const PLATE_PATTERN = /^(?=.*\d)[A-Z0-9. -]{4,15}$/;

/** A plate as typed on a phone: trimmed, upper case, single spaces. */
export const plateSchema = z
  .string()
  .trim()
  .toUpperCase()
  .overwrite((value) => value.replace(/\s+/g, ' '))
  .refine((value) => PLATE_PATTERN.test(value), { params: { key: 'plateFormat' } });

/** What two plates must share to be the same vehicle: "43b1 234.56" and "43B1-234.56" match. */
export function plateKey(plate: string): string {
  return plate.toUpperCase().replace(/[^A-Z0-9]/g, '');
}

/** The places an island of the home page can be themed on; the site translates their names. */
export const ISLAND_LANDMARKS = [
  'DRAGON_BRIDGE',
  'MY_KHE_BEACH',
  'HAI_VAN_PASS',
  'SON_TRA_PENINSULA',
  'MARBLE_MOUNTAINS',
  'HOI_AN_OLD_TOWN',
] as const;
export const islandLandmarkSchema = z.enum(ISLAND_LANDMARKS);
export type IslandLandmark = z.infer<typeof islandLandmarkSchema>;

const optionalSpec = (max: number) => z.int().min(1).max(max).nullable();
const priceSchema = vndSchema.min(1);

const bikeModelShape = {
  name: z.string().trim().min(1).max(60),
  /** The model's address on the public site; unique. */
  slug: slugSchema,
  type: vehicleTypeSchema,
  licenseClass: licenseClassSchema,
  engineCc: optionalSpec(SPEC_LIMITS.engineCc),
  motorWatts: optionalSpec(SPEC_LIMITS.motorWatts),
  topSpeedKmh: optionalSpec(SPEC_LIMITS.topSpeedKmh),
  storageLiters: optionalSpec(SPEC_LIMITS.storageLiters),
  seatHeightMm: optionalSpec(SPEC_LIMITS.seatHeightMm),
  weightKg: optionalSpec(SPEC_LIMITS.weightKg),
  rangeKm: optionalSpec(SPEC_LIMITS.rangeKm),
  dayVnd: priceSchema,
  weekVnd: priceSchema,
  monthVnd: priceSchema,
  hourVnd: priceSchema,
  depositVnd: vndSchema,
  islandLandmark: islandLandmarkSchema.nullable(),
};

type BikeModelSpecs = Pick<
  z.infer<z.ZodObject<typeof bikeModelShape>>,
  'type' | 'engineCc' | 'motorWatts' | 'rangeKm'
>;

/** Electric models are rated in watts and have a range; fuel models in cc. */
function checkSpecs(model: BikeModelSpecs, ctx: z.RefinementCtx): void {
  const issue = (path: string, key: string) =>
    ctx.addIssue({ code: 'custom', path: [path], params: { key } });
  if (model.type === 'ELECTRIC') {
    if (model.motorWatts === null) issue('motorWatts', 'electricNeedsWatts');
    if (model.engineCc !== null) issue('engineCc', 'electricHasNoCc');
    return;
  }
  if (model.engineCc === null) issue('engineCc', 'fuelNeedsCc');
  if (model.motorWatts !== null) issue('motorWatts', 'fuelHasNoWatts');
  if (model.rangeKm !== null) issue('rangeKm', 'rangeOnlyElectric');
}

type BikeModelPrices = Pick<z.infer<z.ZodObject<typeof bikeModelShape>>, 'weekVnd' | 'monthVnd'>;

/** A month under the week price would make 7 days cheaper than 6 (spec §6.3.2: never less for longer). */
function checkPrices(model: BikeModelPrices, ctx: z.RefinementCtx): void {
  if (model.monthVnd < model.weekVnd) {
    ctx.addIssue({ code: 'custom', path: ['monthVnd'], params: { key: 'monthBelowWeek' } });
  }
}

export const bikeModelInputSchema = z
  .strictObject(bikeModelShape)
  .superRefine(checkSpecs)
  .superRefine(checkPrices);
export const createBikeModelRequestSchema = bikeModelInputSchema;
export type CreateBikeModelRequest = z.infer<typeof createBikeModelRequestSchema>;

/** A full replacement of the model (the form always sends every field), plus whether it is in use. */
export const updateBikeModelRequestSchema = z
  .strictObject({ ...bikeModelShape, isActive: z.boolean() })
  .superRefine(checkSpecs)
  .superRefine(checkPrices);
export type UpdateBikeModelRequest = z.infer<typeof updateBikeModelRequestSchema>;

export const bikeModelSchema = z.object({
  ...bikeModelShape,
  id: entityIdSchema,
  isActive: z.boolean(),
  createdAt: timestampSchema,
  updatedAt: timestampSchema,
});
export type BikeModel = z.infer<typeof bikeModelSchema>;

/** The oldest model year a bike of the shop can have. */
export const MODEL_YEAR_MIN = 1990;

/** Makers sell next year's model early; "this year" is read at each check, on the shop's clock. */
function isModelYear(year: number): boolean {
  const thisYear = Number(shopDateOf(new Date()).slice(0, 4));
  return year >= MODEL_YEAR_MIN && year <= thisYear + 1;
}

const modelYearSchema = z
  .int()
  .refine(isModelYear, { params: { key: 'modelYearRange' } })
  .nullable();

/** What the owner's vehicle form replaces; the technical status has its own switch. */
const vehicleEditShape = {
  plate: plateSchema,
  bikeModelId: entityIdSchema,
  locationId: entityIdSchema,
  color: bikeColorSchema,
  modelYear: modelYearSchema,
  purchasedOn: calendarDateSchema,
  purchaseCondition: purchaseConditionSchema,
  warrantyUntil: calendarDateSchema.nullable(),
  odometerKm: z.int().min(0).max(SPEC_LIMITS.odometerKm),
};

const vehicleShape = { ...vehicleEditShape, technicalStatus: technicalStatusSchema };

function checkWarranty(
  vehicle: { purchasedOn: string; warrantyUntil: string | null },
  ctx: z.RefinementCtx,
): void {
  // ISO calendar dates compare correctly as strings.
  if (vehicle.warrantyUntil !== null && vehicle.warrantyUntil < vehicle.purchasedOn) {
    ctx.addIssue({
      code: 'custom',
      path: ['warrantyUntil'],
      params: { key: 'warrantyBeforePurchase' },
    });
  }
}

export const vehicleInputSchema = z.strictObject(vehicleShape).superRefine(checkWarranty);
export const createVehicleRequestSchema = vehicleInputSchema;
export type CreateVehicleRequest = z.infer<typeof createVehicleRequestSchema>;

/**
 * A full replacement, but for the technical status: staff flag maintenance with their own switch,
 * and an owner's form opened before must not undo it. `isActive: false` is a vehicle sold or retired.
 */
export const updateVehicleRequestSchema = z
  .strictObject({ ...vehicleEditShape, isActive: z.boolean() })
  .superRefine(checkWarranty);
export type UpdateVehicleRequest = z.infer<typeof updateVehicleRequestSchema>;

/** The one change staff may make to a vehicle (spec §6.3.4). */
export const vehicleTechnicalStatusRequestSchema = z.strictObject({
  technicalStatus: technicalStatusSchema,
});
export type VehicleTechnicalStatusRequest = z.infer<typeof vehicleTechnicalStatusRequestSchema>;

export const vehicleSchema = z.object({
  ...vehicleShape,
  plate: z.string(),
  id: entityIdSchema,
  isActive: z.boolean(),
  createdAt: timestampSchema,
  updatedAt: timestampSchema,
});
export type Vehicle = z.infer<typeof vehicleSchema>;

/** The whole fleet in one response: the Fleet screen needs both lists together. */
export const fleetResponseSchema = z.object({
  bikeModels: z.array(bikeModelSchema),
  vehicles: z.array(vehicleSchema),
});
export type FleetResponse = z.infer<typeof fleetResponseSchema>;
