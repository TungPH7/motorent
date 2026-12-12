import {
  feeItemInputSchema,
  type CreateFeeItemRequest,
  type FeeItem,
  type FeeItemListResponse,
} from '@motorent/contracts/fee-items';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { useToast } from '~/components/ui/toast/use-toast';
import { useDynamicTranslations } from '~/i18n/use-dynamic-translations';
import { applyServerErrors } from '~/lib/forms/apply-server-errors';
import { formResolver, type WithEmptyNumbers } from '~/lib/forms/form-resolver';
import { errorMessage } from '~/lib/http/error-message';
import { appendToList, replaceInList } from '~/lib/query/list-cache';
import { feeItemsApi } from '../api/fee-items-api';
import { FEE_ITEMS_QUERY_KEY } from '~/lib/settings/settings-query';

export type FeeItemFormValues = WithEmptyNumbers<CreateFeeItemRequest>;

export function useFeeItems() {
  return useQuery<FeeItemListResponse>({
    queryKey: FEE_ITEMS_QUERY_KEY,
    queryFn: feeItemsApi.list,
  });
}

function useFeeItemForm(values: FeeItemFormValues) {
  return useForm<FeeItemFormValues, unknown, CreateFeeItemRequest>({
    resolver: formResolver<FeeItemFormValues, CreateFeeItemRequest>(feeItemInputSchema),
    defaultValues: values,
  });
}

/** Adds a fee, then empties the form for the next one. */
export function useCreateFeeItemForm() {
  const t = useDynamicTranslations();
  const toast = useToast();
  const queryClient = useQueryClient();
  const form = useFeeItemForm({ name: '', amountVnd: null });
  const mutation = useMutation({ mutationFn: feeItemsApi.create });
  const onSubmit = form.handleSubmit(async (body) => {
    try {
      const created = await mutation.mutateAsync(body);
      appendToList(queryClient, FEE_ITEMS_QUERY_KEY, created);
      form.reset();
      toast.show(t('fees.created', { name: created.name }), 'info');
    } catch (error) {
      if (!applyServerErrors(form, error, t)) toast.show(errorMessage(t, error), 'error');
    }
  });
  return { form, onSubmit, isSubmitting: mutation.isPending };
}

/** Renames a fee or changes its amount; whether it is in use stays as it is. */
export function useEditFeeItemForm(item: FeeItem, onDone: () => void) {
  const t = useDynamicTranslations();
  const toast = useToast();
  const queryClient = useQueryClient();
  const form = useFeeItemForm({ name: item.name, amountVnd: item.amountVnd });
  const mutation = useMutation({
    mutationFn: (body: CreateFeeItemRequest) =>
      feeItemsApi.update(item.id, { ...body, isActive: item.isActive }),
  });
  const onSubmit = form.handleSubmit(async (body) => {
    try {
      const saved = await mutation.mutateAsync(body);
      replaceInList(queryClient, FEE_ITEMS_QUERY_KEY, saved);
      toast.show(t('fees.updated', { name: saved.name }), 'info');
      onDone();
    } catch (error) {
      if (!applyServerErrors(form, error, t)) toast.show(errorMessage(t, error), 'error');
    }
  });
  return { form, onSubmit, isSubmitting: mutation.isPending };
}
