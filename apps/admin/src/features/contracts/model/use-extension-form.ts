import {
  extendContractRequestSchema,
  extensionQuote,
  rentDueVnd,
  type Contract,
  type ExtendContractRequest,
} from '@motorent/contracts/contracts';
import type { FleetResponse } from '@motorent/contracts/fleet';
import { holdDurationMinutes, type ScheduleConflict } from '@motorent/contracts/holds';
import { MAX_VND } from '@motorent/contracts/money';
import { MAX_RENTAL_DAYS, MINUTES_PER_DAY } from '@motorent/contracts/pricing';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { useForm, useWatch, type UseFormReturn } from 'react-hook-form';
import { useNavigate } from 'react-router';
import { useFormatter } from 'use-intl';
import { z } from 'zod';
import { useToast } from '~/components/ui/toast/use-toast';
import { useDynamicTranslations } from '~/i18n/use-dynamic-translations';
import { applyServerErrors } from '~/lib/forms/apply-server-errors';
import { formResolver } from '~/lib/forms/form-resolver';
import { renameFieldErrors } from '~/lib/forms/rename-field-errors';
import { useFollowing } from '~/lib/forms/use-following';
import { holdsApi } from '~/lib/holds/holds-api';
import { ApiError } from '~/lib/http/api-error';
import { SHORT_DATE_TIME } from '~/lib/format/date-time-formats';
import { errorMessage } from '~/lib/http/error-message';
import { contractsApi } from '../api/contracts-api';
import { putContract } from './contracts-query';
import {
  checkForeignCash,
  EMPTY_PAYMENT_METHOD,
  foreignCashOf,
  PAYMENT_FIELD_OF,
  paymentMethodShape,
  type PaymentMethodValues,
} from './payment-method-values';

const MS_PER_MINUTE = 60_000;
const MAX_RENTAL_MINUTES = MAX_RENTAL_DAYS * MINUTES_PER_DAY;

export interface ExtensionFormValues extends PaymentMethodValues {
  /** Made once with the form: a save sent again after a lost answer is the same addendum. */
  requestId: string;
  newReturnAt: string | null;
  paperExtraVnd: number | null;
  adjustmentReason: string;
  rentVnd: number | null;
  note: string;
}

export type ExtensionForm = UseFormReturn<ExtensionFormValues, unknown, ExtendContractRequest>;

/** The request's names of the fields that the form names otherwise. */
const FORM_FIELD_OF: Record<string, string> = { ...PAYMENT_FIELD_OF, 'payment.rentVnd': 'rentVnd' };

function extensionFormSchema(contract: Contract) {
  return z
    .object({
      requestId: z.string(),
      newReturnAt: z.string(),
      paperExtraVnd: z.number().int().min(0).max(MAX_VND),
      adjustmentReason: z.string(),
      rentVnd: z.number().int().min(0).max(MAX_VND),
      note: z.string(),
      ...paymentMethodShape,
    })
    .superRefine((values, ctx) => {
      if (Date.parse(values.newReturnAt) <= Date.parse(contract.returnAt)) {
        ctx.addIssue({
          code: 'custom',
          path: ['newReturnAt'],
          params: { key: 'extensionNotLater' },
        });
      }
      checkForeignCash(values, ctx);
    })
    .transform((values): ExtendContractRequest => ({
      requestId: values.requestId,
      newReturnAt: values.newReturnAt,
      paperExtraVnd: values.paperExtraVnd,
      adjustmentReason: values.adjustmentReason,
      payment: {
        rentVnd: values.rentVnd,
        method: values.method,
        foreignCash: foreignCashOf(values),
      },
      note: values.note,
      acknowledgeConflicts: false,
    }))
    .pipe(extendContractRequestSchema);
}

/** A save waiting for staff to say "extend anyway" or "change it". */
interface PendingClash {
  body: ExtendContractRequest;
  conflicts: ScheduleConflict[];
}

/** The rental's whole new length in minutes, when the new return is a later time within a year. */
function newDurationOf(contract: Contract, newReturnAt: string | null): number | null {
  if (newReturnAt === null || Date.parse(newReturnAt) <= Date.parse(contract.returnAt)) return null;
  const minutes = holdDurationMinutes(contract.pickupAt, newReturnAt);
  return minutes <= MAX_RENTAL_MINUTES ? minutes : null;
}

/**
 * ADM-RENT04: an extension addendum. The extra is priced from the model the rental keeps (the whole
 * rental to its new return, less what was listed); the paper may differ with a reason. The rent
 * taken now defaults to what the new paper total makes due, less what was paid.
 */
export function useExtensionForm(contract: Contract, fleet: FleetResponse) {
  const t = useDynamicTranslations();
  const toast = useToast();
  const format = useFormatter();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [clash, setClash] = useState<PendingClash | null>(null);
  // The rent due is worked out as of when the form opened: the addendum is written now.
  const [openedAt] = useState(() => Date.now());
  const [initial] = useState<ExtensionFormValues>(() => ({
    requestId: crypto.randomUUID(),
    newReturnAt: null,
    paperExtraVnd: null,
    adjustmentReason: '',
    rentVnd: null,
    note: '',
    ...EMPTY_PAYMENT_METHOD,
  }));
  const form: ExtensionForm = useForm({
    resolver: formResolver<ExtensionFormValues, ExtendContractRequest>(
      extensionFormSchema(contract),
      FORM_FIELD_OF,
    ),
    defaultValues: initial,
  });
  const mutation = useMutation({
    mutationFn: (body: ExtendContractRequest) => contractsApi.extend(contract.id, body),
  });
  const [newReturnAt, paperExtra] = useWatch({
    control: form.control,
    name: ['newReturnAt', 'paperExtraVnd'],
  });
  const model = fleet.bikeModels.find((item) => item.id === contract.pricedModelId);
  const duration = newDurationOf(contract, newReturnAt);
  const quote =
    model !== undefined && duration !== null && newReturnAt !== null
      ? extensionQuote(model, {
          pickupAt: contract.pickupAt,
          newReturnAt,
          listedRentVnd: contract.listedRentVnd,
        })
      : null;
  const elapsedMinutes = Math.floor((openedAt - Date.parse(contract.pickupAt)) / MS_PER_MINUTE);
  const rentDue =
    duration !== null && paperExtra !== null
      ? Math.max(
          0,
          rentDueVnd(contract.paperRentVnd + paperExtra, duration, elapsedMinutes) -
            contract.rentPaidVnd,
        )
      : null;

  const follow = useFollowing(form);
  const listedExtra = quote?.listedExtraVnd;
  useEffect(() => follow('paperExtraVnd', listedExtra), [follow, listedExtra]);
  useEffect(() => follow('rentVnd', rentDue), [follow, rentDue]);
  // A clash is about the values it was checked with: a change means saving (and checking) again.
  useEffect(
    () => form.subscribe({ formState: { values: true }, callback: () => setClash(null) }),
    [form],
  );

  const differs = quote !== null && paperExtra !== null && paperExtra !== quote.listedExtraVnd;
  const checkFields = () => toast.show(t('common.checkFields'), 'error');
  const fail = (error: unknown) => {
    if (applyServerErrors(form, renameFieldErrors(error, FORM_FIELD_OF), t)) checkFields();
    else toast.show(errorMessage(t, error), 'error');
  };

  const showClashes = async (body: ExtendContractRequest): Promise<boolean> => {
    const { conflicts } = await holdsApi.check({
      vehicleId: contract.vehicle.id,
      pickupAt: contract.returnAt,
      returnAt: body.newReturnAt,
      holdId: null,
      contractId: contract.id,
    });
    if (conflicts.length === 0) return false;
    setClash({ body, conflicts });
    return true;
  };

  const save = async (body: ExtendContractRequest) => {
    try {
      const saved = await mutation.mutateAsync(body);
      putContract(queryClient, saved);
      toast.show(
        t('contracts.extend.saved', {
          time: format.dateTime(new Date(body.newReturnAt), SHORT_DATE_TIME),
        }),
        'info',
      );
      await navigate(`/contracts/${contract.id}`);
    } catch (error) {
      // Someone took the bike since the check: show what it clashes with now.
      if (error instanceof ApiError && error.code === 'SCHEDULE_CONFLICT') {
        if (await showClashes(body).catch(() => false)) return;
      }
      fail(error);
    }
  };

  const onSubmit = form.handleSubmit(async (body) => {
    setClash(null);
    if (differs && body.adjustmentReason === '') {
      form.setError('adjustmentReason', { type: 'manual', message: t('contracts.reasonRequired') });
      checkFields();
      return;
    }
    try {
      if (await showClashes(body)) return;
    } catch (error) {
      fail(error);
      return;
    }
    await save(body);
  }, checkFields);

  const saveAnyway = async () => {
    if (!clash) return;
    const body = { ...clash.body, acknowledgeConflicts: true };
    setClash(null);
    await save(body);
  };

  return {
    form,
    quote,
    differs,
    onSubmit,
    clash,
    saveAnyway,
    revise: () => setClash(null),
    isSubmitting: mutation.isPending,
  };
}
