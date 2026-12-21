import { Injectable } from '@nestjs/common';
import {
  shopValueId,
  type ShopValue,
  type ShopValueChoice,
  type ShopValueKey,
  type ShopValueRef,
} from '@motorent/contracts/shop-values';
import { PrismaService } from '../../database/prisma.service';
import type { BikeModel } from '../../generated/prisma/client';
import { SettingsService } from '../settings/settings.service';

const MODEL_VALUES: readonly { key: ShopValueKey; column: keyof BikeModel }[] = [
  { key: 'MODEL_DAY', column: 'dayVnd' },
  { key: 'MODEL_WEEK', column: 'weekVnd' },
  { key: 'MODEL_MONTH', column: 'monthVnd' },
  { key: 'MODEL_HOUR', column: 'hourVnd' },
  { key: 'MODEL_DEPOSIT', column: 'depositVnd' },
];

/** The numbers an article can take from A2, with the value each has now (spec §6.5). */
@Injectable()
export class ShopValuesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly settings: SettingsService,
  ) {}

  async list(): Promise<ShopValueChoice[]> {
    const models = await this.prisma.bikeModel.findMany({
      where: { isActive: true },
      orderBy: [{ name: 'asc' }, { id: 'asc' }],
    });
    const shop = await this.settings.get();
    const choices: ShopValueChoice[] = models.flatMap((model) =>
      MODEL_VALUES.map(({ key, column }) => ({
        ref: { key, modelId: model.id },
        value: { type: 'VND' as const, amount: Number(model[column]) },
        modelName: model.name,
      })),
    );
    choices.push(
      {
        ref: { key: 'DELIVERY_FREE_DISTANCE', modelId: null },
        value: { type: 'DISTANCE', meters: shop.delivery.freeDistanceMeters },
        modelName: null,
      },
      {
        ref: { key: 'DELIVERY_FEE_PER_KM', modelId: null },
        value: { type: 'VND', amount: shop.delivery.feePerKmVnd },
        modelName: null,
      },
    );
    if (shop.openingHours !== null) {
      choices.push({
        ref: { key: 'OPENING_HOURS', modelId: null },
        value: { type: 'OPENING_HOURS', hours: shop.openingHours },
        modelName: null,
      });
    }
    return choices;
  }

  /** The value each reference has now; a reference with no entry is missing (retired model, no hours). */
  async resolve(refs: readonly ShopValueRef[]): Promise<Map<string, ShopValue>> {
    const wanted = new Set(refs.map(shopValueId));
    const values = new Map<string, ShopValue>();
    for (const choice of await this.list()) {
      const id = shopValueId(choice.ref);
      if (wanted.has(id)) values.set(id, choice.value);
    }
    return values;
  }
}
