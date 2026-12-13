import {
  createContractBookRequestSchema,
  voidPaperNumberRequestSchema,
  type ContractBook,
  type CreateContractBookRequest,
  type VoidPaperNumberRequest,
} from '@motorent/contracts/alerts';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { useFormatter } from 'use-intl';
import { useToast } from '~/components/ui/toast/use-toast';
import { useDynamicTranslations } from '~/i18n/use-dynamic-translations';
import { applyServerErrors } from '~/lib/forms/apply-server-errors';
import { formResolver, type WithEmptyNumbers } from '~/lib/forms/form-resolver';
import { errorMessage } from '~/lib/http/error-message';
import { settingsApi } from '~/lib/settings/settings-api';
import { CONTRACT_BOOKS_QUERY_KEY } from '~/lib/settings/settings-query';

export type BookFormValues = WithEmptyNumbers<CreateContractBookRequest>;
export type VoidFormValues = WithEmptyNumbers<VoidPaperNumberRequest>;

/** Cuốn hợp đồng (ADM-SET04, owner): the books, a new one, a sheet voided. */
export function useContractBooksPage() {
  const t = useDynamicTranslations();
  const format = useFormatter();
  const query = useQuery({
    queryKey: CONTRACT_BOOKS_QUERY_KEY,
    queryFn: settingsApi.contractBooks,
  });
  const books = query.data?.data ?? [];
  return {
    books,
    isLoading: query.isPending,
    /** Loaded, and no book yet: the page explains what a book is for. */
    isEmpty: query.isSuccess && books.length === 0,
    missingText: (book: ContractBook) =>
      t('books.missing', { numbers: format.list(book.missing.map(String)) }),
    errorText: query.isError ? errorMessage(t, query.error) : null,
    retry: () => void query.refetch(),
  };
}

/** Adds a book, then empties the form. */
export function useCreateBookForm() {
  const t = useDynamicTranslations();
  const toast = useToast();
  const queryClient = useQueryClient();
  const form = useForm<BookFormValues, unknown, CreateContractBookRequest>({
    resolver: formResolver<BookFormValues, CreateContractBookRequest>(
      createContractBookRequestSchema,
    ),
    defaultValues: { prefix: '', firstNumber: null, lastNumber: null },
  });
  const mutation = useMutation({ mutationFn: settingsApi.createContractBook });
  const onSubmit = form.handleSubmit(async (body) => {
    try {
      await mutation.mutateAsync(body);
      await queryClient.invalidateQueries({ queryKey: CONTRACT_BOOKS_QUERY_KEY });
      form.reset();
      toast.show(t('books.added'), 'info');
    } catch (error) {
      if (!applyServerErrors(form, error, t)) toast.show(errorMessage(t, error), 'error');
    }
  });
  return { form, onSubmit, isSubmitting: mutation.isPending };
}

/** Voids a sheet of a book with its reason. */
export function useVoidForm(book: ContractBook) {
  const t = useDynamicTranslations();
  const toast = useToast();
  const queryClient = useQueryClient();
  const form = useForm<VoidFormValues, unknown, VoidPaperNumberRequest>({
    resolver: formResolver<VoidFormValues, VoidPaperNumberRequest>(voidPaperNumberRequestSchema),
    defaultValues: { number: null, reason: '' },
  });
  const mutation = useMutation({
    mutationFn: (body: VoidPaperNumberRequest) => settingsApi.voidPaperNumber(book.id, body),
  });
  const onSubmit = form.handleSubmit(async (body) => {
    try {
      await mutation.mutateAsync(body);
      await queryClient.invalidateQueries({ queryKey: CONTRACT_BOOKS_QUERY_KEY });
      form.reset();
      toast.show(t('books.voided', { number: body.number }), 'info');
    } catch (error) {
      if (!applyServerErrors(form, error, t)) toast.show(errorMessage(t, error), 'error');
    }
  });
  return { form, onSubmit, isSubmitting: mutation.isPending };
}
