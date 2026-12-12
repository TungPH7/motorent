import {
  licenseCovers,
  priceAdjustments,
  RENT_PERIOD_DAYS,
  type CreateContractRequest,
} from '@motorent/contracts/contracts';
import type { FleetResponse } from '@motorent/contracts/fleet';
import { holdDurationMinutes, type ScheduleConflict } from '@motorent/contracts/holds';
import { MINUTES_PER_DAY } from '@motorent/contracts/pricing';
import type { ShopSettings } from '@motorent/contracts/settings';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { useForm, useWatch, type UseFormReturn } from 'react-hook-form';
import { useNavigate } from 'react-router';
import { useQuote } from '~/components/rental/quote-panel/use-quote';
import { useToast } from '~/components/ui/toast/use-toast';
import { useDynamicTranslations } from '~/i18n/use-dynamic-translations';
import { useCustomer } from '~/lib/customers/customers-query';
import { applyServerErrors } from '~/lib/forms/apply-server-errors';
import { formResolver } from '~/lib/forms/form-resolver';
import { renameFieldErrors } from '~/lib/forms/rename-field-errors';
import { holdsApi } from '~/lib/holds/holds-api';
import { ApiError } from '~/lib/http/api-error';
import { errorMessage } from '~/lib/http/error-message';
import { asRentalForm } from '~/lib/rental/rental-form';
import { contractsApi } from '../api/contracts-api';
import {
  contractFormSchema,
  contractFormValues,
  contractVehicles,
  type ContractFormValues,
  type ContractStart,
} from './contract-form-values';
import { putContract } from './contracts-query';
import { useContractDefaults } from './use-contract-defaults';

export type ContractForm = UseFormReturn<ContractFormValues, unknown, CreateContractRequest>;

/** A save waiting for staff to say "enter it anyway" or "change it". */
interface PendingClash {
  body: CreateContractRequest;
  conflicts: ScheduleConflict[];
}

/** The request's names of the fields that the form names otherwise (api and request schema). */
const FORM_FIELD_OF: Record<string, string> = {
  customerId: 'customer',
  'payment.rentVnd': 'rentPaidVnd',
  'payment.method': 'paymentMethod',
  'payment.foreignCash.currency': 'foreignCurrency',
  'payment.foreignCash.amount': 'foreignAmount',
  'deposit.amountVnd': 'depositVnd',
  'deposit.method': 'depositMethod',
  'itemsGiven.helmets': 'helmets',
  'itemsGiven.raincoats': 'raincoats',
  'itemsGiven.registrationCopy': 'registrationCopy',
};

/**
 * ADM-RENT03: enters the paper contract at handover. The listed price comes from the shared rules;
 * a paper amount that differs needs a reason, a rider short of the model's licence needs the
 * signed undertaking, and a clash is shown before saving, as for a hold.
 */
export function useContractForm(
  start: ContractStart,
  fleet: FleetResponse,
  settings: ShopSettings,
) {
  const t = useDynamicTranslations();
  const toast = useToast();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [vehicles] = useState(() => contractVehicles(fleet, start.hold));
  const [initial] = useState(() => contractFormValues(start, new Date()));
  const [clash, setClash] = useState<PendingClash | null>(null);
  const form: ContractForm = useForm({
    resolver: formResolver<ContractFormValues, CreateContractRequest>(
      contractFormSchema,
      FORM_FIELD_OF,
    ),
    defaultValues: initial,
  });
  const mutation = useMutation({ mutationFn: contractsApi.create });
  const [customer, vehicleId, driverIds, pickupAt, returnAt] = useWatch({
    control: form.control,
    name: ['customer', 'vehicleId', 'driverIds', 'pickupAt', 'returnAt'],
  });
  const detail = useCustomer(customer?.id);
  const vehicle = vehicles.find((item) => item.id === vehicleId);
  const model = fleet.bikeModels.find((item) => item.id === vehicle?.bikeModelId);
  const quote = useQuote(asRentalForm(form), vehicles, fleet.bikeModels, settings.delivery);
  useContractDefaults(form, quote, vehicle, model);

  // A clash is about the values it was checked with: a change means saving (and checking) again.
  useEffect(
    () => form.subscribe({ formState: { values: true }, callback: () => setClash(null) }),
    [form],
  );

  const riders = detail.data?.drivers ?? [];
  const lacking =
    model === undefined
      ? []
      : riders.filter(
          (driver) =>
            driverIds.includes(driver.id) &&
            !licenseCovers(driver.licenseClass, model.licenseClass),
        );
  const minutes =
    pickupAt !== null && returnAt !== null ? holdDurationMinutes(pickupAt, returnAt) : 0;

  /** A long form on a phone: the field in error may be off screen, so say it as well. */
  const checkFields = () => toast.show(t('common.checkFields'), 'error');

  const fail = (error: unknown) => {
    const named = renameFieldErrors(error, FORM_FIELD_OF);
    if (applyServerErrors(form, named, t)) checkFields();
    else toast.show(errorMessage(t, error), 'error');
  };

  const showClashes = async (body: CreateContractRequest): Promise<boolean> => {
    const { conflicts } = await holdsApi.check({
      vehicleId: body.vehicleId,
      pickupAt: body.pickupAt,
      returnAt: body.returnAt,
      holdId: body.holdId,
    });
    if (conflicts.length === 0) return false;
    setClash({ body, conflicts });
    return true;
  };

  const save = async (body: CreateContractRequest) => {
    try {
      const saved = await mutation.mutateAsync(body);
      putContract(queryClient, saved);
      toast.show(t('contracts.created', { name: saved.customer.fullName }), 'info');
      await navigate(`/contracts/${saved.id}`);
    } catch (error) {
      // Someone took the bike since the check: show what it clashes with now.
      if (error instanceof ApiError && error.code === 'SCHEDULE_CONFLICT') {
        if (await showClashes(body).catch(() => false)) return;
      }
      fail(error);
    }
  };

  /** What the api would refuse: a reason for a paper amount off the listed price, the undertaking. */
  const missingConsent = (body: CreateContractRequest): boolean => {
    let missing = false;
    const listed = {
      rentVnd: quote?.rent.totalVnd ?? body.paperRentVnd,
      deliveryFeeVnd:
        body.delivery === null ? 0 : (quote?.deliveryFeeVnd ?? body.paperDeliveryFeeVnd),
    };
    const paper = { rentVnd: body.paperRentVnd, deliveryFeeVnd: body.paperDeliveryFeeVnd };
    if (priceAdjustments(listed, paper).length > 0 && body.adjustmentReason === '') {
      form.setError('adjustmentReason', { type: 'manual', message: t('contracts.reasonRequired') });
      missing = true;
    }
    if (lacking.length > 0 && !body.unlicensedAcknowledged) {
      form.setError('unlicensedAcknowledged', {
        type: 'manual',
        message: t('contracts.unlicensedRequired'),
      });
      missing = true;
    }
    return missing;
  };

  const onSubmit = form.handleSubmit(async (body) => {
    setClash(null);
    if (missingConsent(body)) return;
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
    vehicles,
    bikeModels: fleet.bikeModels,
    customerDetail: detail.data,
    model,
    quote,
    lacking,
    longRental: minutes > RENT_PERIOD_DAYS * MINUTES_PER_DAY,
    onSubmit,
    clash,
    saveAnyway,
    revise: () => setClash(null),
    isSubmitting: form.formState.isSubmitting || mutation.isPending,
  };
}
