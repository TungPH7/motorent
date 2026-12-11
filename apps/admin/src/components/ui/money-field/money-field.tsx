import { useTranslations } from 'use-intl';
import { NumberField, type NumberFieldProps } from '../number-field/number-field';

export type MoneyFieldProps = Omit<NumberFieldProps, 'unit' | 'fractionDigits'>;

/**
 * An amount in whole đồng: digits only, so "150.000 đ" or "150,000" pasted in read as 150000 and a
 * sign or decimals cannot get in. Use with react-hook-form's Controller.
 */
export function MoneyField(props: MoneyFieldProps) {
  const t = useTranslations('common');
  return <NumberField {...props} unit={t('currencyVnd')} fractionDigits={0} />;
}
