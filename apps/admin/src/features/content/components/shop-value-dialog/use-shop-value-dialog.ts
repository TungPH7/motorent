import {
  SHOP_VALUE_KEYS,
  type ShopValueKey,
  type ShopValueRef,
} from '@motorent/contracts/shop-values';
import { useState } from 'react';
import { useDynamicTranslations } from '~/i18n/use-dynamic-translations';
import { errorMessage } from '~/lib/http/error-message';
import { useShopValueText } from '../../model/use-shop-value-text';
import { useShopValues } from '../../model/use-shop-values';

const isShopValueKey = (value: string): value is ShopValueKey =>
  SHOP_VALUE_KEYS.some((key) => key === value);

/**
 * Which number to insert: the kind first, then the model when the kind is a model price. Only what
 * A2 lists is offered (a retired model, or opening hours the shop never set, are not).
 */
export function useShopValueDialog(onPick: (ref: ShopValueRef) => void) {
  const t = useDynamicTranslations();
  const text = useShopValueText();
  const query = useShopValues();
  const [pickedKey, setPickedKey] = useState<ShopValueKey | null>(null);
  const [pickedModel, setPickedModel] = useState<string | null>(null);

  const choices = query.data ?? [];
  const kinds = SHOP_VALUE_KEYS.filter((key) => choices.some((choice) => choice.ref.key === key));
  const key = pickedKey !== null && kinds.includes(pickedKey) ? pickedKey : (kinds[0] ?? null);
  const ofKind = choices.filter((choice) => choice.ref.key === key);
  const choice = ofKind.find((item) => item.ref.modelId === pickedModel) ?? ofKind[0];
  const needsModel = choice !== undefined && choice.ref.modelId !== null;

  return {
    isLoading: query.isPending,
    loadError: query.isError ? errorMessage(t, query.error) : null,
    isEmpty: query.isSuccess && kinds.length === 0,
    kinds: kinds.map((kind) => ({ value: kind, label: text.keyLabel(kind) })),
    key,
    selectKey: (value: string) => {
      if (isShopValueKey(value)) setPickedKey(value);
    },
    needsModel,
    models: ofKind.flatMap((item) =>
      item.ref.modelId === null ? [] : [{ value: item.ref.modelId, label: item.modelName ?? '' }],
    ),
    modelId: choice?.ref.modelId ?? '',
    selectModel: setPickedModel,
    currentValue: choice === undefined ? null : text.valueText(choice.value),
    canInsert: choice !== undefined,
    insert: () => {
      if (choice !== undefined) onPick(choice.ref);
    },
  };
}
