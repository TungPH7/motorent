import { shopValueId, type ShopValueRef } from '@motorent/contracts/shop-values';
import { useShopValueText } from '../../model/use-shop-value-text';
import { useShopValues } from '../../model/use-shop-values';

/**
 * The words of a number chip, "Giá ngày · Honda Lead: 150.000 đ". A number the shop no longer lists
 * (a retired model) shows "—", which is what the site shows too.
 */
export function useShopValueChip(ref: ShopValueRef | null) {
  const text = useShopValueText();
  const values = useShopValues();
  if (ref === null) return { text: text.missing, missing: true };
  const choice = values.data?.find((item) => shopValueId(item.ref) === shopValueId(ref));
  if (choice === undefined && values.isPending) {
    return { text: text.chipText(ref, undefined, text.loadingValue), missing: false };
  }
  return { text: text.chipText(ref, choice, text.missing), missing: choice === undefined };
}
