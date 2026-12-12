import { describe, expect, it } from 'vitest';
import { COUNTRY_CODES } from './countries.js';
import {
  createCustomerRequestSchema,
  createDriverRequestSchema,
  documentKey,
  phoneKey,
  phoneSearchKey,
  phoneTailKey,
} from './customers.js';
import { issuesOf } from './testing/issues.js';

// Made-up guest: the repo is public, so no real names, numbers or passports.
const guest = {
  fullName: 'Jane Smith',
  phone: '+84 905 123 456',
  phoneHasWhatsApp: true,
  nationality: 'GB',
  documentType: 'PASSPORT',
  documentNumber: 'B1234567',
  hotel: 'Khách sạn Biển Xanh, Mỹ Khê',
  emergencyContact: 'John Smith +44 7700 900123',
};

const licensed = {
  fullName: 'Jane Smith',
  licenseClass: 'A1',
  licenseNumber: '790123456789',
  licenseIssuedOn: '2019-04-02',
};

describe('country codes', () => {
  it('lists every current ISO 3166-1 alpha-2 code once, in order', () => {
    expect(COUNTRY_CODES).toHaveLength(249);
    expect([...COUNTRY_CODES].sort()).toEqual(COUNTRY_CODES);
    expect(new Set(COUNTRY_CODES).size).toBe(COUNTRY_CODES.length);
  });

  it('names each code in the browser and server locale data', () => {
    const names = new Intl.DisplayNames(['en'], { type: 'region', fallback: 'none' });
    expect(COUNTRY_CODES.filter((code) => names.of(code) === undefined)).toEqual([]);
  });
});

describe('customer keys', () => {
  it('keys a document and a phone the way staff type them', () => {
    expect(documentKey('b 123-4567')).toBe(documentKey('B1234567'));
    expect(phoneKey('+84 905 123 456')).toBe('84905123456');
  });

  it('finds a number saved with +84 from the way it is dialled at home', () => {
    expect(phoneKey('+84 905 123 456')).toContain(phoneSearchKey('0905 123'));
    expect(phoneSearchKey('+84905')).toBe('84905');
  });

  it('finds a number saved as dialled at home from its international form', () => {
    expect(phoneKey('0905 123 456')).toContain(phoneTailKey('+84 90 512 34 56'));
    expect(phoneKey('07700 900123')).toContain(phoneTailKey('+44 7700 900123'));
    expect(phoneTailKey('0905 123')).toBeNull();
  });
});

describe('customer request', () => {
  it('accepts a guest known only by name and phone', () => {
    const result = createCustomerRequestSchema.safeParse({
      fullName: 'Jane Smith',
      phone: '+84 905 123 456',
      phoneHasWhatsApp: false,
      nationality: null,
      documentType: null,
      documentNumber: null,
      hotel: '',
      emergencyContact: '',
    });
    expect(result.success).toBe(true);
  });

  it('keeps the document number trimmed and in capitals', () => {
    const result = createCustomerRequestSchema.parse({ ...guest, documentNumber: ' b1234567 ' });
    expect(result.documentNumber).toBe('B1234567');
  });

  it('needs a type with a document number, and the reverse', () => {
    expect(
      issuesOf(createCustomerRequestSchema.safeParse({ ...guest, documentType: null })),
    ).toEqual([{ path: 'documentType', key: 'documentIncomplete' }]);
    expect(
      issuesOf(createCustomerRequestSchema.safeParse({ ...guest, documentNumber: null })),
    ).toEqual([{ path: 'documentNumber', key: 'documentIncomplete' }]);
  });

  it('needs a phone with enough digits to call', () => {
    expect(issuesOf(createCustomerRequestSchema.safeParse({ ...guest, phone: 'hotel' }))).toEqual([
      { path: 'phone', key: 'phoneNeedsDigits' },
    ]);
  });

  it('refuses a nationality that is not a country code', () => {
    expect(createCustomerRequestSchema.safeParse({ ...guest, nationality: 'UK' }).success).toBe(
      false,
    );
  });
});

describe('driver request', () => {
  it('asks a driver with a licence for its number and date', () => {
    expect(
      issuesOf(
        createDriverRequestSchema.safeParse({
          ...licensed,
          licenseNumber: null,
          licenseIssuedOn: null,
        }),
      ),
    ).toEqual([
      { path: 'licenseNumber', key: 'licenseNeedsNumber' },
      { path: 'licenseIssuedOn', key: 'licenseNeedsIssueDate' },
    ]);
  });

  it('asks a driver without a licence for neither', () => {
    expect(
      createDriverRequestSchema.safeParse({
        fullName: 'Tom Smith',
        licenseClass: 'NONE',
        licenseNumber: null,
        licenseIssuedOn: null,
      }).success,
    ).toBe(true);
    expect(
      issuesOf(createDriverRequestSchema.safeParse({ ...licensed, licenseClass: 'NONE' })),
    ).toEqual([
      { path: 'licenseNumber', key: 'noLicenseHasNoDetails' },
      { path: 'licenseIssuedOn', key: 'noLicenseHasNoDetails' },
    ]);
  });
});
