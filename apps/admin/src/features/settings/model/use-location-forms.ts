import {
  locationInputSchema,
  type CreateLocationRequest,
  type Location,
} from '@motorent/contracts/locations';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { useToast } from '~/components/ui/toast/use-toast';
import { useDynamicTranslations } from '~/i18n/use-dynamic-translations';
import { applyServerErrors } from '~/lib/forms/apply-server-errors';
import { formResolver } from '~/lib/forms/form-resolver';
import { errorMessage } from '~/lib/http/error-message';
import { locationsApi } from '~/lib/locations/locations-api';
import { LOCATIONS_QUERY_KEY } from '~/lib/locations/use-locations';
import { appendToList, replaceInList } from '~/lib/query/list-cache';

function useLocationForm(values: CreateLocationRequest) {
  return useForm<CreateLocationRequest, unknown, CreateLocationRequest>({
    resolver: formResolver<CreateLocationRequest, CreateLocationRequest>(locationInputSchema),
    defaultValues: values,
  });
}

/** Adds a location, then empties the form. */
export function useCreateLocationForm() {
  const t = useDynamicTranslations();
  const toast = useToast();
  const queryClient = useQueryClient();
  const form = useLocationForm({ name: '', address: '' });
  const mutation = useMutation({ mutationFn: locationsApi.create });
  const onSubmit = form.handleSubmit(async (body) => {
    try {
      const created = await mutation.mutateAsync(body);
      appendToList(queryClient, LOCATIONS_QUERY_KEY, created);
      form.reset();
      toast.show(t('locations.created', { name: created.name }), 'info');
    } catch (error) {
      if (!applyServerErrors(form, error, t)) toast.show(errorMessage(t, error), 'error');
    }
  });
  return { form, onSubmit, isSubmitting: mutation.isPending };
}

/** Renames a location or changes its address; whether it is in use stays as it is. */
export function useEditLocationForm(location: Location, onDone: () => void) {
  const t = useDynamicTranslations();
  const toast = useToast();
  const queryClient = useQueryClient();
  const form = useLocationForm({ name: location.name, address: location.address });
  const mutation = useMutation({
    mutationFn: (body: CreateLocationRequest) =>
      locationsApi.update(location.id, { ...body, isActive: location.isActive }),
  });
  const onSubmit = form.handleSubmit(async (body) => {
    try {
      const saved = await mutation.mutateAsync(body);
      replaceInList(queryClient, LOCATIONS_QUERY_KEY, saved);
      toast.show(t('locations.updated', { name: saved.name }), 'info');
      onDone();
    } catch (error) {
      if (!applyServerErrors(form, error, t)) toast.show(errorMessage(t, error), 'error');
    }
  });
  return { form, onSubmit, isSubmitting: mutation.isPending };
}
