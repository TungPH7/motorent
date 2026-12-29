import { Injectable } from '@nestjs/common';
import { modelAvailability, type BusyInterval } from '@motorent/contracts/availability';
import { SHOP_PHOTO_OWNER_ID } from '@motorent/contracts/photos';
import type {
  PublicBikeModel,
  PublicBikeModelList,
  PublicImage,
  PublicSite,
} from '@motorent/contracts/public-site';
import type { MeasurementSettings } from '@motorent/contracts/measurement';
import { shopDateOf } from '@motorent/contracts/shop-time';
import { slugSchema } from '@motorent/contracts/slug';
import { activeThemeOn } from '@motorent/contracts/themes';
import { Clock } from '../../common/clock/clock';
import { notFound } from '../../common/errors/http-errors';
import { LISTED_MODEL } from '../../common/listed-model';
import { rentalSegments, SCHEDULED_RENTAL_INCLUDE } from '../../common/schedule/find-conflicts';
import { PrismaService } from '../../database/prisma.service';
import type { Prisma } from '../../generated/prisma/client';
import { ExchangeRatesService } from '../exchange-rates/exchange-rates.service';
import { SettingsService } from '../settings/settings.service';
import { StorageService } from '../storage/storage.service';
import { sortUnits } from './public-site.rules';

/** All the site reads of a bike: the id finds its calendar and never leaves the api. */
const LISTED_VEHICLE = {
  id: true,
  technicalStatus: true,
  plate: true,
  color: true,
  modelYear: true,
} as const;

type ModelRow = Prisma.BikeModelGetPayload<{
  include: { vehicles: { select: typeof LISTED_VEHICLE } };
}>;

/** The site measures only when there is a GA4 id or an Ads id to send to. */
function toPublicMeasurement(measurement: MeasurementSettings): PublicSite['measurement'] {
  const { ga4Id, adsId, adsChatLabel, adsCallLabel } = measurement;
  return ga4Id === null && adsId === null ? null : { ga4Id, adsId, adsChatLabel, adsCallLabel };
}

const HERO_KINDS = ['HOME_HERO_WIDE', 'HOME_HERO_TALL'] as const;

@Injectable()
export class PublicSiteService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly settings: SettingsService,
    private readonly storage: StorageService,
    private readonly rates: ExchangeRatesService,
    private readonly clock: Clock,
  ) {}

  async site(): Promise<PublicSite> {
    const [settings, rates, homeHero] = await Promise.all([
      this.settings.get(),
      this.rates.current(),
      this.homeHero(),
    ]);
    const chatChannels = settings.chatChannels
      .filter((channel) => channel.enabled)
      .map(({ app, handle }) => ({ app, handle }));
    const wechatOn = chatChannels.some((channel) => channel.app === 'WECHAT');
    const qr = wechatOn
      ? await this.prisma.photo.findFirst({
          where: {
            ownerType: 'SHOP',
            ownerId: SHOP_PHOTO_OWNER_ID,
            kind: 'WECHAT_QR',
            hidden: false,
          },
          orderBy: { receivedAt: 'desc' },
        })
      : null;
    return {
      shopName: settings.shopName,
      shortName: settings.shortName,
      phone: settings.phone,
      address: settings.address,
      email: settings.email,
      openingHours: settings.openingHours,
      mapPoint: settings.mapPoint,
      delivery: settings.delivery,
      chatChannels,
      secondApps: settings.secondApps,
      googleRating: settings.googleRating,
      googleReviewUrl: settings.googleReviewUrl,
      wechatQrUrl: qr ? this.storage.publicUrl(qr.storageKey) : null,
      homeHero,
      rates,
      activeTheme: activeThemeOn(settings.themes, shopDateOf(this.clock.now())),
      measurement: toPublicMeasurement(settings.measurement),
      naverVerification: settings.measurement.naverVerification,
    };
  }

  /** The newest live hero picture of each shape. */
  private async homeHero(): Promise<PublicSite['homeHero']> {
    const rows = await this.prisma.photo.findMany({
      where: {
        ownerType: 'SHOP',
        ownerId: SHOP_PHOTO_OWNER_ID,
        kind: { in: [...HERO_KINDS] },
        hidden: false,
      },
      orderBy: { receivedAt: 'desc' },
    });
    const newest = (kind: (typeof HERO_KINDS)[number]) => {
      const row = rows.find((photo) => photo.kind === kind);
      return row ? this.toImage(row) : null;
    };
    return { wide: newest('HOME_HERO_WIDE'), tall: newest('HOME_HERO_TALL') };
  }

  private toImage(row: {
    storageKey: string;
    width: number | null;
    height: number | null;
  }): PublicImage {
    return { url: this.storage.publicUrl(row.storageKey), width: row.width, height: row.height };
  }

  async bikeModels(): Promise<PublicBikeModelList> {
    return { data: await this.listed(LISTED_MODEL) };
  }

  /** A slug that cannot be one is simply not found: the site's addresses are not checked twice. */
  async bikeModel(slug: string): Promise<PublicBikeModel> {
    const [model] = slugSchema.safeParse(slug).success
      ? await this.listed({ ...LISTED_MODEL, slug })
      : [];
    if (!model) throw notFound('No such bike model.');
    return model;
  }

  /** The models asked for, read in one pass each for bikes, rentals, holds and photos. */
  private async listed(where: Prisma.BikeModelWhereInput): Promise<PublicBikeModel[]> {
    const now = this.clock.now();
    const models: ModelRow[] = await this.prisma.bikeModel.findMany({
      where,
      include: {
        vehicles: { where: { isActive: true }, select: LISTED_VEHICLE },
      },
      // The electric bikes first, then the scooters (the enum's order in schema.prisma).
      orderBy: [{ type: 'asc' }, { dayVnd: 'asc' }, { name: 'asc' }],
    });
    const vehicleIds = models.flatMap((model) => model.vehicles.map((vehicle) => vehicle.id));
    const [busy, photos] = await Promise.all([
      this.busyByVehicle(vehicleIds, now),
      this.prisma.photo.findMany({
        where: {
          ownerType: 'BIKE_MODEL',
          ownerId: { in: models.map((model) => model.id) },
          hidden: false,
        },
        orderBy: { receivedAt: 'asc' },
      }),
    ]);
    const photosOf = (modelId: string, kind: 'BIKE_MODEL' | 'BIKE_ISLAND') =>
      photos.filter((photo) => photo.ownerId === modelId && photo.kind === kind);
    const islandOf = (modelId: string) => {
      const newest = photosOf(modelId, 'BIKE_ISLAND').at(-1);
      return newest ? this.toImage(newest) : null;
    };
    const calendarOf = (vehicle: ModelRow['vehicles'][number]) => ({
      technicalStatus: vehicle.technicalStatus,
      busy: busy.get(vehicle.id) ?? [],
    });
    return models.map((model) => ({
      slug: model.slug,
      name: model.name,
      type: model.type,
      licenseClass: model.licenseClass,
      engineCc: model.engineCc,
      motorWatts: model.motorWatts,
      topSpeedKmh: model.topSpeedKmh,
      storageLiters: model.storageLiters,
      seatHeightMm: model.seatHeightMm,
      weightKg: model.weightKg,
      rangeKm: model.rangeKm,
      dayVnd: model.dayVnd,
      weekVnd: model.weekVnd,
      monthVnd: model.monthVnd,
      hourVnd: model.hourVnd,
      depositVnd: model.depositVnd,
      photos: photosOf(model.id, 'BIKE_MODEL').map((photo) => ({
        ...this.toImage(photo),
        depthUrl:
          photo.depthStorageKey === null ? null : this.storage.publicUrl(photo.depthStorageKey),
        color: photo.color,
      })),
      island: islandOf(model.id),
      islandLandmark: model.islandLandmark,
      availability: modelAvailability({ vehicles: model.vehicles.map(calendarOf), now }),
      units: sortUnits(
        model.vehicles.map((vehicle) => ({
          plate: vehicle.plate,
          color: vehicle.color,
          modelYear: vehicle.modelYear,
          // A bike's status is the model's rule applied to that bike alone.
          availability: modelAvailability({ vehicles: [calendarOf(vehicle)], now }),
        })),
      ),
    }));
  }

  /**
   * What keeps each bike from now on: every part of a rental not yet back (a late one until now, a
   * swapped one on each bike for its part) and holds still held.
   */
  private async busyByVehicle(
    vehicleIds: string[],
    now: Date,
  ): Promise<Map<string, BusyInterval[]>> {
    const [contracts, holds] = await Promise.all([
      this.prisma.contract.findMany({
        where: {
          status: 'ACTIVE',
          OR: [
            { vehicleId: { in: vehicleIds } },
            { swaps: { some: { toVehicleId: { in: vehicleIds } } } },
          ],
        },
        include: SCHEDULED_RENTAL_INCLUDE,
      }),
      this.prisma.hold.findMany({
        where: { status: 'HELD', vehicleId: { in: vehicleIds }, returnAt: { gt: now } },
        select: { vehicleId: true, pickupAt: true, returnAt: true },
      }),
    ]);
    const busy = new Map<string, BusyInterval[]>();
    const add = (vehicleId: string, interval: BusyInterval) =>
      busy.set(vehicleId, [...(busy.get(vehicleId) ?? []), interval]);
    for (const contract of contracts) {
      for (const segment of rentalSegments(contract, now)) {
        add(segment.vehicleId, { from: new Date(segment.from), until: new Date(segment.until) });
      }
    }
    for (const hold of holds) add(hold.vehicleId, { from: hold.pickupAt, until: hold.returnAt });
    return busy;
  }
}
