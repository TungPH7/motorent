import type { CustomerDetail, DocumentType } from '@motorent/contracts/customers';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { useToast } from '~/components/ui/toast/use-toast';
import { useDynamicTranslations } from '~/i18n/use-dynamic-translations';
import { customerInputOf } from '~/lib/customers/customer-input';
import { customersApi } from '~/lib/customers/customers-api';
import { putCustomer } from '~/lib/customers/customers-query';
import { ApiError } from '~/lib/http/api-error';
import { errorMessage } from '~/lib/http/error-message';

type DocumentField = 'documentType' | 'documentNumber';

/** The guest's passport or ID card, taken at handover: the rest of the guest stays as it is. */
export function useDocumentFields(customer: CustomerDetail) {
  const t = useDynamicTranslations();
  const toast = useToast();
  const queryClient = useQueryClient();
  const [documentType, setDocumentType] = useState<DocumentType | ''>(customer.documentType ?? '');
  const [documentNumber, setDocumentNumber] = useState(customer.documentNumber ?? '');
  const [errors, setErrors] = useState<Partial<Record<DocumentField, string>>>({});
  const mutation = useMutation({
    mutationFn: (type: DocumentType) =>
      customersApi.update(customer.id, {
        ...customerInputOf(customer),
        documentType: type,
        documentNumber: documentNumber.trim(),
      }),
  });

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const missing: Partial<Record<DocumentField, string>> = {};
    if (documentType === '') missing.documentType = t('validation.required');
    if (documentNumber.trim() === '') missing.documentNumber = t('validation.required');
    setErrors(missing);
    if (documentType === '' || Object.keys(missing).length > 0) return;
    try {
      const saved = await mutation.mutateAsync(documentType);
      putCustomer(queryClient, saved);
      toast.show(t('contracts.documentSaved', { name: saved.fullName }), 'info');
    } catch (error) {
      const fieldErrors = error instanceof ApiError ? error.fieldErrors : [];
      const shown: Partial<Record<DocumentField, string>> = {};
      for (const fieldError of fieldErrors) {
        if (fieldError.field !== 'documentType' && fieldError.field !== 'documentNumber') continue;
        const key = [`errors.${fieldError.message}`, `validation.${fieldError.message}`].find((k) =>
          t.has(k),
        );
        shown[fieldError.field] = t(key ?? 'validation.invalid');
      }
      if (Object.keys(shown).length > 0) setErrors(shown);
      else toast.show(errorMessage(t, error), 'error');
    }
  };

  return {
    documentType,
    setDocumentType,
    documentNumber,
    setDocumentNumber,
    errors,
    onSubmit: (event: FormEvent<HTMLFormElement>) => void onSubmit(event),
    isSaving: mutation.isPending,
  };
}
