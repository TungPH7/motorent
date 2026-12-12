import {
  PAYMENT_METHODS,
  type ForeignCash,
  type PaymentMethod,
} from '@motorent/contracts/contracts';
import type { UseFormReturn } from 'react-hook-form';
import { z } from 'zod';

const CURRENCY_CODE = /^[A-Z]{3}$/;

/** How money was taken: cash or a transfer, and foreign cash counted as its VND amount. */
export interface PaymentMethodValues {
  method: PaymentMethod;
  foreignOn: boolean;
  foreignCurrency: string;
  foreignAmount: number | null;
}

export const EMPTY_PAYMENT_METHOD: PaymentMethodValues = {
  method: 'CASH',
  foreignOn: false,
  foreignCurrency: '',
  foreignAmount: null,
};

/** The form fields of a payment method, for a form schema's object. */
export const paymentMethodShape = {
  method: z.enum(PAYMENT_METHODS),
  foreignOn: z.boolean(),
  foreignCurrency: z.string(),
  foreignAmount: z.number().nullable(),
};

/** Foreign cash needs its 3-letter code and an amount above 0. */
export function checkForeignCash(values: PaymentMethodValues, ctx: z.RefinementCtx): void {
  if (!values.foreignOn) return;
  if (!CURRENCY_CODE.test(values.foreignCurrency.trim().toUpperCase())) {
    ctx.addIssue({ code: 'custom', path: ['foreignCurrency'], params: { key: 'currencyCode' } });
  }
  if (values.foreignAmount === null || values.foreignAmount <= 0) {
    ctx.addIssue({ code: 'custom', path: ['foreignAmount'], params: { key: 'required' } });
  }
}

export function foreignCashOf(values: PaymentMethodValues): ForeignCash | null {
  return values.foreignOn
    ? { currency: values.foreignCurrency.trim().toUpperCase(), amount: values.foreignAmount ?? 0 }
    : null;
}

/** The request's names of a payment's fields that the form names otherwise. */
export const PAYMENT_FIELD_OF: Record<string, string> = {
  'payment.method': 'method',
  'payment.foreignCash.currency': 'foreignCurrency',
  'payment.foreignCash.amount': 'foreignAmount',
};

/** A form with these fields, seen by the shared payment fields through them. */
export type PaymentMethodForm = UseFormReturn<PaymentMethodValues>;

/**
 * The one cast of the shared payment fields: react-hook-form cannot type a field path of a generic
 * form. Safe while the form keeps PaymentMethodValues' fields (checked by `extends`).
 */
export function asPaymentMethodForm<T extends PaymentMethodValues, C, R>(
  form: UseFormReturn<T, C, R>,
): PaymentMethodForm {
  return form as unknown as PaymentMethodForm;
}
