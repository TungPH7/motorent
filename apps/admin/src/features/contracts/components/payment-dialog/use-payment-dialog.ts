import {
  PAYMENT_CATEGORIES,
  PAYMENT_METHODS,
  recordPaymentRequestSchema,
  type Contract,
  type RecordPaymentRequest,
} from '@motorent/contracts/contracts';
import { MAX_VND } from '@motorent/contracts/money';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
import { useToast } from '~/components/ui/toast/use-toast';
import { useDynamicTranslations } from '~/i18n/use-dynamic-translations';
import { applyServerErrors } from '~/lib/forms/apply-server-errors';
import { formResolver } from '~/lib/forms/form-resolver';
import { renameFieldErrors } from '~/lib/forms/rename-field-errors';
import { errorMessage } from '~/lib/http/error-message';
import { contractsApi } from '../../api/contracts-api';
import { putContract } from '../../model/contracts-query';

export interface PaymentFormValues {
  /** Made when the dialog opens: pressing "Lưu" again after a lost answer records nothing new. */
  requestId: string;
  category: RecordPaymentRequest['category'];
  /** Money given back, or a mistyped payment taken back: sent as a negative amount with a reason. */
  giveBack: boolean;
  amountVnd: number | null;
  method: RecordPaymentRequest['method'];
  foreignOn: boolean;
  foreignCurrency: string;
  foreignAmount: number | null;
  note: string;
}

const EMPTY: PaymentFormValues = {
  requestId: '',
  category: 'RENT',
  giveBack: false,
  amountVnd: null,
  method: 'CASH',
  foreignOn: false,
  foreignCurrency: '',
  foreignAmount: null,
  note: '',
};

const paymentFormSchema = z
  .object({
    requestId: z.string(),
    category: z.enum(PAYMENT_CATEGORIES),
    giveBack: z.boolean(),
    amountVnd: z.number().int().min(1).max(MAX_VND),
    method: z.enum(PAYMENT_METHODS),
    foreignOn: z.boolean(),
    foreignCurrency: z.string(),
    foreignAmount: z.number().nullable(),
    note: z.string(),
  })
  .superRefine((values, ctx) => {
    if (values.giveBack && values.note.trim() === '') {
      ctx.addIssue({ code: 'custom', path: ['note'], params: { key: 'reasonRequired' } });
    }
    if (!values.foreignOn || values.giveBack) return;
    if (!/^[A-Z]{3}$/.test(values.foreignCurrency.trim().toUpperCase())) {
      ctx.addIssue({ code: 'custom', path: ['foreignCurrency'], params: { key: 'currencyCode' } });
    }
    if (values.foreignAmount === null || values.foreignAmount <= 0) {
      ctx.addIssue({ code: 'custom', path: ['foreignAmount'], params: { key: 'required' } });
    }
  })
  .transform((values): RecordPaymentRequest => ({
    requestId: values.requestId,
    category: values.category,
    amountVnd: values.giveBack ? -values.amountVnd : values.amountVnd,
    method: values.method,
    foreignCash:
      values.foreignOn && !values.giveBack
        ? {
            currency: values.foreignCurrency.trim().toUpperCase(),
            amount: values.foreignAmount ?? 0,
          }
        : null,
    note: values.note,
  }))
  .pipe(recordPaymentRequestSchema);

/** The request's names of the fields that the dialog names otherwise. */
const FORM_FIELD_OF: Record<string, string> = {
  'foreignCash.currency': 'foreignCurrency',
  'foreignCash.amount': 'foreignAmount',
};

/**
 * A later payment, such as the next 30-day period (§6.3.2), filled in with the rent owing; or money
 * given back, or a mistyped payment taken back, as a negative amount with its reason (§6.3.4).
 */
export function usePaymentDialog(contract: Contract, open: boolean, onDone: () => void) {
  const t = useDynamicTranslations();
  const toast = useToast();
  const queryClient = useQueryClient();
  const form = useForm<PaymentFormValues, unknown, RecordPaymentRequest>({
    resolver: formResolver<PaymentFormValues, RecordPaymentRequest>(
      paymentFormSchema,
      FORM_FIELD_OF,
    ),
    defaultValues: EMPTY,
  });
  const [foreignOn, giveBack] = useWatch({
    control: form.control,
    name: ['foreignOn', 'giveBack'],
  });
  const owing = contract.rentOwingVnd;
  const wasOpen = useRef(false);
  // Each time the dialog opens it starts afresh, with the rent owing as the amount. Only then: the
  // contract read again while it is open (after a lost answer) keeps the requestId and what was typed.
  useEffect(() => {
    if (open && !wasOpen.current) {
      form.reset({ ...EMPTY, requestId: crypto.randomUUID(), amountVnd: owing > 0 ? owing : null });
    }
    wasOpen.current = open;
  }, [open, owing, form]);
  const mutation = useMutation({
    mutationFn: (body: RecordPaymentRequest) => contractsApi.recordPayment(contract.id, body),
  });
  const onSubmit = form.handleSubmit(async (body) => {
    try {
      putContract(queryClient, await mutation.mutateAsync(body));
      toast.show(t('contracts.page.paymentSaved'), 'info');
      form.reset(EMPTY);
      onDone();
    } catch (error) {
      if (!applyServerErrors(form, renameFieldErrors(error, FORM_FIELD_OF), t)) {
        toast.show(errorMessage(t, error), 'error');
      }
    }
  });
  return { form, foreignOn, giveBack, onSubmit, isSubmitting: mutation.isPending };
}
