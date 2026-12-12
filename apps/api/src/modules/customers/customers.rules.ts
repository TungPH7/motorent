import { ConflictException } from '@nestjs/common';
import type { CountryCode } from '@motorent/contracts/countries';
import {
  documentKey,
  phoneSearchKey,
  phoneTailKey,
  type Customer,
  type Driver,
} from '@motorent/contracts/customers';
import { ERROR_CODES } from '@motorent/contracts/errors';
import { toCalendarDate } from '../../common/lib/calendar-date';
import type {
  Customer as CustomerRow,
  Driver as DriverRow,
  Prisma,
} from '../../generated/prisma/client';

/** Fewer characters than this match half the customers, so phone and document search skip them. */
const MIN_KEY_SEARCH_LENGTH = 3;

/** A name, a phone however it is dialled, or a document number however it is typed. */
export function customerSearchWhere(q: string): Prisma.CustomerWhereInput {
  if (q === '') return {};
  const phone = phoneSearchKey(q);
  const phoneTail = phoneTailKey(q);
  const document = documentKey(q);
  return {
    OR: [
      { fullName: { contains: q, mode: 'insensitive' } },
      ...(phone.length >= MIN_KEY_SEARCH_LENGTH ? [{ phoneKey: { contains: phone } }] : []),
      ...(phoneTail === null ? [] : [{ phoneKey: { contains: phoneTail } }]),
      ...(document.length >= MIN_KEY_SEARCH_LENGTH
        ? [{ documentKey: { contains: document } }]
        : []),
    ],
  };
}

export function documentTaken(): ConflictException {
  return new ConflictException({
    code: ERROR_CODES.CONFLICT_DOCUMENT_TAKEN,
    message: 'Another customer has this document.',
    errors: [{ field: 'documentNumber', message: ERROR_CODES.CONFLICT_DOCUMENT_TAKEN }],
  });
}

export function toCustomer(row: CustomerRow): Customer {
  return {
    id: row.id,
    fullName: row.fullName,
    phone: row.phone,
    phoneHasWhatsApp: row.phoneHasWhatsApp,
    // Written only through countryCodeSchema.
    nationality: row.nationality as CountryCode | null,
    documentType: row.documentType,
    documentNumber: row.documentNumber,
    hotel: row.hotel,
    emergencyContact: row.emergencyContact,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export function toDriver(row: DriverRow): Driver {
  return {
    id: row.id,
    customerId: row.customerId,
    fullName: row.fullName,
    licenseClass: row.licenseClass,
    licenseNumber: row.licenseNumber,
    licenseIssuedOn: row.licenseIssuedOn ? toCalendarDate(row.licenseIssuedOn) : null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}
