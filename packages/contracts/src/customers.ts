import { z } from 'zod';
import { countryCodeSchema } from './countries.js';
import { calendarDateSchema, timestampSchema } from './dates.js';
import { licenseClassSchema } from './fleet.js';
import { entityIdSchema } from './ids.js';

export const DOCUMENT_TYPES = ['PASSPORT', 'NATIONAL_ID'] as const;
export type DocumentType = (typeof DOCUMENT_TYPES)[number];
export const documentTypeSchema = z.enum(DOCUMENT_TYPES);

/** Fewer digits than this cannot be a number anyone can call. */
const MIN_PHONE_DIGITS = 6;

/** What two document numbers must share to be one document: "b 123-4567" and "B1234567" match. */
export function documentKey(number: string): string {
  return number.toUpperCase().replace(/[^A-Z0-9]/g, '');
}

/** The digits of a phone number: "+84 905 123 456" is stored as "84905123456". */
export function phoneKey(phone: string): string {
  return phone.replace(/\D/g, '');
}

/** A phone search without its leading zeros, so "0905 123", as dialled at home, finds "+84 905…". */
export function phoneSearchKey(query: string): string {
  return phoneKey(query).replace(/^0+/, '');
}

/**
 * Digits a number keeps whatever prefix it is dialled with: Vietnam's mobile numbers have nine
 * after the "0" or "+84", and the last nine of a longer number are just as telling.
 */
export const PHONE_TAIL_DIGITS = 9;

/**
 * The last nine digits of a longer search, so "+84 90 512 34 56" (as a message shows it) finds a
 * number saved as "0905 123 456"; null when the search is not that long.
 */
export function phoneTailKey(query: string): string | null {
  const digits = phoneKey(query);
  return digits.length > PHONE_TAIL_DIGITS ? digits.slice(-PHONE_TAIL_DIGITS) : null;
}

const customerShape = {
  fullName: z.string().trim().min(1).max(120),
  phone: z
    .string()
    .trim()
    .min(1)
    .max(30)
    .refine((value) => phoneKey(value).length >= MIN_PHONE_DIGITS, {
      params: { key: 'phoneNeedsDigits' },
    }),
  phoneHasWhatsApp: z.boolean(),
  nationality: countryCodeSchema.nullable(),
  documentType: documentTypeSchema.nullable(),
  documentNumber: z.string().trim().toUpperCase().min(1).max(30).nullable(),
  /** Where the guest stays in Da Nang. */
  hotel: z.string().trim().max(200),
  emergencyContact: z.string().trim().max(200),
};

type CustomerDocument = Pick<
  z.infer<z.ZodObject<typeof customerShape>>,
  'documentType' | 'documentNumber'
>;

/** A document number means nothing without its type, and a type nothing without its number. */
function checkDocument(customer: CustomerDocument, ctx: z.RefinementCtx): void {
  const issue = (path: string) =>
    ctx.addIssue({ code: 'custom', path: [path], params: { key: 'documentIncomplete' } });
  if (customer.documentNumber !== null && customer.documentType === null) issue('documentType');
  if (customer.documentType !== null && customer.documentNumber === null) issue('documentNumber');
}

/**
 * A guest needs only a name and a phone when a bike is held for them (a WhatsApp enquiry has no
 * passport yet); the contract asks for the document in plan 4.
 */
export const customerInputSchema = z.strictObject(customerShape).superRefine(checkDocument);
export const createCustomerRequestSchema = customerInputSchema;
export type CreateCustomerRequest = z.infer<typeof createCustomerRequestSchema>;
/** A full replacement: the form always sends every field. */
export const updateCustomerRequestSchema = customerInputSchema;
export type UpdateCustomerRequest = z.infer<typeof updateCustomerRequestSchema>;

const driverShape = {
  fullName: z.string().trim().min(1).max(120),
  /** `NONE`: the driver has no licence. */
  licenseClass: licenseClassSchema,
  licenseNumber: z.string().trim().min(1).max(30).nullable(),
  licenseIssuedOn: calendarDateSchema.nullable(),
};

type DriverLicence = z.infer<z.ZodObject<typeof driverShape>>;

function checkLicence(driver: DriverLicence, ctx: z.RefinementCtx): void {
  const issue = (path: string, key: string) =>
    ctx.addIssue({ code: 'custom', path: [path], params: { key } });
  if (driver.licenseClass === 'NONE') {
    if (driver.licenseNumber !== null) issue('licenseNumber', 'noLicenseHasNoDetails');
    if (driver.licenseIssuedOn !== null) issue('licenseIssuedOn', 'noLicenseHasNoDetails');
    return;
  }
  if (driver.licenseNumber === null) issue('licenseNumber', 'licenseNeedsNumber');
  if (driver.licenseIssuedOn === null) issue('licenseIssuedOn', 'licenseNeedsIssueDate');
}

/** Who rides the bike, which need not be the renter (a couple renting one bike). */
export const driverInputSchema = z.strictObject(driverShape).superRefine(checkLicence);
export const createDriverRequestSchema = driverInputSchema;
export type CreateDriverRequest = z.infer<typeof createDriverRequestSchema>;
export const updateDriverRequestSchema = driverInputSchema;
export type UpdateDriverRequest = z.infer<typeof updateDriverRequestSchema>;

export const driverSchema = z.object({
  ...driverShape,
  id: entityIdSchema,
  customerId: entityIdSchema,
  createdAt: timestampSchema,
  updatedAt: timestampSchema,
});
export type Driver = z.infer<typeof driverSchema>;

export const customerSchema = z.object({
  ...customerShape,
  id: entityIdSchema,
  createdAt: timestampSchema,
  updatedAt: timestampSchema,
});
export type Customer = z.infer<typeof customerSchema>;

/** A customer with their riders and how many contracts they have had (§6.3.1). */
export const customerDetailSchema = customerSchema.extend({
  drivers: z.array(driverSchema),
  rentalCount: z.int().min(0),
});
export type CustomerDetail = z.infer<typeof customerDetailSchema>;

/** Most customers a search returns: enough to pick from on a phone. */
export const CUSTOMER_SEARCH_LIMIT = 20;
export const CUSTOMER_QUERY_MAX_LENGTH = 60;

export const customerListQuerySchema = z.object({
  q: z.string().trim().max(CUSTOMER_QUERY_MAX_LENGTH).default(''),
});
export type CustomerListQuery = z.infer<typeof customerListQuerySchema>;

export const customerListResponseSchema = z.object({ data: z.array(customerSchema) });
export type CustomerListResponse = z.infer<typeof customerListResponseSchema>;
