import { DEFAULT_SECOND_APP, EMPTY_CHAT_CHANNELS } from '@motorent/contracts/chat';
import type { SessionUser } from '@motorent/contracts/auth';
import type { Customer, Driver } from '@motorent/contracts/customers';
import type { ProblemDetails } from '@motorent/contracts/errors';
import type { FeeItem } from '@motorent/contracts/fee-items';
import type { Hold } from '@motorent/contracts/holds';
import type { Contract } from '@motorent/contracts/contracts';
import { REQUIRED_PHOTO_KINDS, type Photo } from '@motorent/contracts/photos';
import type { BikeModel, Vehicle } from '@motorent/contracts/fleet';
import type { Location } from '@motorent/contracts/locations';
import type { PublicSite } from '@motorent/contracts/public-site';
import { DEFAULT_MEASUREMENT_SETTINGS } from '@motorent/contracts/measurement';
import { WEEKDAYS, type ShopSettings } from '@motorent/contracts/settings';
import { DEFAULT_THEME_SETTINGS } from '@motorent/contracts/themes';
import { API_PREFIX } from '@motorent/contracts/http';
import { HttpResponse, http } from 'msw';

/** Absolute api URL as the app requests it in jsdom (origin http://localhost:3000). */
export const apiUrl = (path: string) => `http://localhost:3000${API_PREFIX}${path}`;

export const ownerUser: SessionUser = {
  id: 'u-owner',
  username: 'chu',
  displayName: 'Chủ tiệm',
  role: 'OWNER',
};
export const staffUser: SessionUser = {
  id: 'u-staff',
  username: 'lan',
  displayName: 'Lan',
  role: 'STAFF',
};

export const writerUser: SessionUser = {
  id: 'u-writer',
  username: 'mai',
  displayName: 'Mai',
  role: 'WRITER',
};

/** A problem+json response like the api sends. */
export function problem(status: number, code: string, extra: Partial<ProblemDetails> = {}) {
  return HttpResponse.json(
    { type: 'about:blank', title: 'Error', status, code, ...extra },
    { status, headers: { 'Content-Type': 'application/problem+json' } },
  );
}

/** Signed in as `user` (GET /auth/me). */
export const signedInAs = (user: SessionUser) =>
  http.get(apiUrl('/auth/me'), () => HttpResponse.json(user));

/** Signed out: /auth/me and /auth/refresh both answer 401. */
export const signedOut = [
  http.get(apiUrl('/auth/me'), () => problem(401, 'AUTH_REQUIRED')),
  http.post(apiUrl('/auth/refresh'), () => problem(401, 'AUTH_REFRESH_INVALID')),
];

/** Defaults: signed out. */
export const defaultHandlers = [...signedOut];

const CREATED_AT = '2026-12-01T00:00:00.000Z';

/** Shop settings as GET /settings returns them; opening hours 08:00–20:00, closed on Sunday. */
export const shopSettingsFixture: ShopSettings = {
  shopName: 'Tiệm Thử',
  shortName: 'Thử',
  phone: '0905 000 000',
  address: '1 Bạch Đằng, Đà Nẵng',
  email: '',
  openingHours: WEEKDAYS.map((day) => ({
    day,
    closed: day === 'SUN',
    opensAt: '08:00',
    closesAt: '20:00',
  })),
  mapPoint: null,
  delivery: { freeDistanceMeters: 2_000, feePerKmVnd: 15_000 },
  chatChannels: EMPTY_CHAT_CHANNELS,
  secondApps: DEFAULT_SECOND_APP,
  googleReviewUrl: '',
  googleRating: null,
  themes: DEFAULT_THEME_SETTINGS,
  measurement: DEFAULT_MEASUREMENT_SETTINGS,
};

export function locationFixture(overrides: Partial<Location> = {}): Location {
  return {
    id: 'loc-1',
    name: 'Cơ sở 1',
    address: '1 Bạch Đằng',
    isActive: true,
    createdAt: CREATED_AT,
    updatedAt: CREATED_AT,
    ...overrides,
  };
}

export function feeItemFixture(overrides: Partial<FeeItem> = {}): FeeItem {
  return {
    id: 'fee-1',
    name: 'Mất chìa khóa',
    amountVnd: 200_000,
    isActive: true,
    createdAt: CREATED_AT,
    updatedAt: CREATED_AT,
    ...overrides,
  };
}

/** Honda Lead with the prices of the spec's example (150k / 900k / 2.5M, 30k an hour). */
export function bikeModelFixture(overrides: Partial<BikeModel> = {}): BikeModel {
  return {
    id: 'model-1',
    name: 'Honda Lead',
    slug: 'honda-lead',
    type: 'SCOOTER',
    licenseClass: 'A1',
    engineCc: 125,
    motorWatts: null,
    topSpeedKmh: null,
    storageLiters: 37,
    seatHeightMm: null,
    weightKg: null,
    rangeKm: null,
    dayVnd: 150_000,
    weekVnd: 900_000,
    monthVnd: 2_500_000,
    hourVnd: 30_000,
    depositVnd: 2_000_000,
    islandLandmark: null,
    isActive: true,
    createdAt: CREATED_AT,
    updatedAt: CREATED_AT,
    ...overrides,
  };
}

export function vehicleFixture(overrides: Partial<Vehicle> = {}): Vehicle {
  return {
    id: 'vehicle-1',
    plate: '43B1-234.56',
    bikeModelId: 'model-1',
    locationId: 'loc-1',
    color: 'WHITE',
    modelYear: null,
    purchasedOn: '2026-11-02',
    purchaseCondition: 'NEW',
    warrantyUntil: null,
    odometerKm: 1_200,
    technicalStatus: 'AVAILABLE',
    isActive: true,
    createdAt: CREATED_AT,
    updatedAt: CREATED_AT,
    ...overrides,
  };
}

/** A made-up guest (the repo is public): British passport, WhatsApp on the phone. */
export function customerFixture(overrides: Partial<Customer> = {}): Customer {
  return {
    id: 'customer-1',
    fullName: 'Jane Smith',
    phone: '+84 905 123 456',
    phoneHasWhatsApp: true,
    nationality: 'GB',
    documentType: 'PASSPORT',
    documentNumber: 'B1234567',
    hotel: 'Khách sạn Biển Xanh',
    emergencyContact: '',
    createdAt: CREATED_AT,
    updatedAt: CREATED_AT,
    ...overrides,
  };
}

export function driverFixture(overrides: Partial<Driver> = {}): Driver {
  return {
    id: 'driver-1',
    customerId: 'customer-1',
    fullName: 'Jane Smith',
    licenseClass: 'A1',
    licenseNumber: '790123456789',
    licenseIssuedOn: '2019-04-02',
    createdAt: CREATED_AT,
    updatedAt: CREATED_AT,
    ...overrides,
  };
}

/** Jane Smith holds the Lead from 08:00 on Monday 21 Dec to 08:00 on Thursday 24 Dec (shop time). */
export function holdFixture(overrides: Partial<Hold> = {}): Hold {
  return {
    id: 'hold-1',
    status: 'HELD',
    vehicle: {
      id: 'vehicle-1',
      plate: '43B1-234.56',
      bikeModelId: 'model-1',
      bikeModelName: 'Honda Lead',
      technicalStatus: 'AVAILABLE',
    },
    customer: {
      id: 'customer-1',
      fullName: 'Jane Smith',
      phone: '+84 905 123 456',
      phoneHasWhatsApp: true,
    },
    pickupAt: '2026-12-21T01:00:00.000Z',
    returnAt: '2026-12-24T01:00:00.000Z',
    delivery: null,
    note: '',
    cancelReason: null,
    contractId: null,
    overdue: false,
    createdBy: { id: 'u-staff', displayName: 'Lan' },
    createdAt: CREATED_AT,
    updatedAt: CREATED_AT,
    ...overrides,
  };
}

/** Jane's rental of the Lead from her hold: 3 days, paper 50.000 đ below the listed price. */
export function contractFixture(overrides: Partial<Contract> = {}): Contract {
  return {
    id: 'contract-1',
    paperNumber: 'A-0123',
    status: 'ACTIVE',
    location: { id: 'loc-1', name: 'Cơ sở 1' },
    customer: {
      id: 'customer-1',
      fullName: 'Jane Smith',
      phone: '+84 905 123 456',
      nationality: 'GB',
      documentType: 'PASSPORT',
      documentNumber: 'B1234567',
    },
    drivers: [{ id: 'driver-1', fullName: 'Jane Smith', licenseClass: 'A1' }],
    vehicle: {
      id: 'vehicle-1',
      plate: '43B1-234.56',
      bikeModelId: 'model-1',
      bikeModelName: 'Honda Lead',
      licenseClass: 'A1',
      type: 'SCOOTER',
    },
    pickupAt: '2026-12-21T01:00:00.000Z',
    returnAt: '2026-12-24T01:00:00.000Z',
    delivery: null,
    listedRentVnd: 450_000,
    listedDeliveryFeeVnd: 0,
    paperRentVnd: 400_000,
    paperDeliveryFeeVnd: 0,
    adjustmentReason: 'Khách quen',
    pricedModelId: 'model-1',
    adjustments: [{ line: 'RENT', kind: 'DISCOUNT', amountVnd: 50_000, reason: 'Khách quen' }],
    deposit: { amountVnd: 2_000_000, method: 'CASH', heldVnd: 2_000_000 },
    depositMovements: [
      {
        kind: 'RECEIVED',
        amountVnd: 2_000_000,
        method: 'CASH',
        at: CREATED_AT,
        by: { id: 'u-staff', displayName: 'Lan' },
      },
    ],
    payments: [
      {
        id: 'payment-1',
        category: 'RENT',
        amountVnd: 400_000,
        method: 'CASH',
        foreignCash: null,
        note: '',
        receivedAt: CREATED_AT,
        receivedBy: { id: 'u-staff', displayName: 'Lan' },
      },
    ],
    rentPaidVnd: 400_000,
    rentOwingVnd: 0,
    handoverOdometerKm: 1_250,
    extensions: [],
    swaps: [],
    return: null,
    itemsGiven: { helmets: 2, raincoats: 1, registrationCopy: true },
    pickupOdometerKm: 1_250,
    fuelPercent: 50,
    unlicensedDriver: false,
    guarantee: 'DOCUMENT_PHOTO_AND_DEPOSIT',
    holdId: 'hold-1',
    note: '',
    missingPhotoKinds: [...REQUIRED_PHOTO_KINDS.CONTRACT],
    overdue: false,
    photosComplete: false,
    createdBy: { id: 'u-staff', displayName: 'Lan' },
    createdAt: CREATED_AT,
    updatedAt: CREATED_AT,
    ...overrides,
  };
}

export function photoFixture(overrides: Partial<Photo> = {}): Photo {
  return {
    id: 'photo-1',
    clientId: '3b241101-e2bb-4255-8caf-4136c566a962',
    kind: 'ODOMETER',
    ownerType: 'CONTRACT',
    ownerId: 'contract-1',
    takenAt: null,
    receivedAt: CREATED_AT,
    width: null,
    height: null,
    depthUrl: null,
    color: null,
    uploadedBy: { id: 'u-staff', displayName: 'Lan' },
    hidden: false,
    ...overrides,
  };
}

/** The public site as GET /public/site returns it; no theme runs unless a test says so. */
export const publicSiteFixture: PublicSite = {
  shopName: 'Tiệm Thử',
  shortName: 'Thử',
  phone: '0905 000 000',
  address: '1 Bạch Đằng, Đà Nẵng',
  email: '',
  openingHours: null,
  mapPoint: null,
  delivery: { freeDistanceMeters: 2_000, feePerKmVnd: 15_000 },
  chatChannels: [],
  secondApps: DEFAULT_SECOND_APP,
  googleRating: null,
  googleReviewUrl: '',
  wechatQrUrl: null,
  homeHero: { wide: null, tall: null },
  rates: null,
  activeTheme: null,
  measurement: null,
  naverVerification: null,
};
