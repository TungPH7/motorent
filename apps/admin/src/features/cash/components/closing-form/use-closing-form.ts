import { closingNeedsNote, type CashPeriod } from '@motorent/contracts/cash';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { useToast } from '~/components/ui/toast/use-toast';
import { useDynamicTranslations } from '~/i18n/use-dynamic-translations';
import { ApiError } from '~/lib/http/api-error';
import { errorMessage } from '~/lib/http/error-message';
import { cashApi } from '../../api/cash-api';
import { refreshCash } from '../../model/cash-query';

interface ClosingErrors {
  counted?: string;
  note?: string;
}

/**
 * The count of the drawer. The figures shown are sent back: when the drawer moved meanwhile the
 * api refuses, the figures are read again and the count stays for a second look. Cash the owner
 * handed over (for refunds) is in the drawer on top of what was expected. `userId` is set when the
 * owner closes someone else's drawer.
 */
export function useClosingForm(period: CashPeriod, userId: string | undefined) {
  const t = useDynamicTranslations();
  const toast = useToast();
  const queryClient = useQueryClient();
  // One id per closing: a resend after a lost answer finds the same closing.
  const [requestId, setRequestId] = useState(() => crypto.randomUUID());
  const [counted, setCounted] = useState<number | null>(null);
  const [fromOwner, setFromOwner] = useState<number | null>(null);
  const [note, setNote] = useState('');
  const [errors, setErrors] = useState<ClosingErrors>({});
  const mutation = useMutation({ mutationFn: cashApi.submit });
  const expectedVnd = period.figures.expectedVnd;
  const heldVnd = expectedVnd + (fromOwner ?? 0);

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (counted === null) {
      setErrors({ counted: t('validation.required') });
      return;
    }
    if (closingNeedsNote(heldVnd, counted, note)) {
      setErrors({ note: t('errors.CASH_NOTE_REQUIRED') });
      return;
    }
    setErrors({});
    try {
      await mutation.mutateAsync({
        requestId,
        expectedVnd,
        receivedFromOwnerVnd: fromOwner ?? 0,
        countedVnd: counted,
        note: note.trim(),
        ...(userId === undefined ? {} : { userId }),
      });
      toast.show(t('cash.closed'), 'info');
      setCounted(null);
      setFromOwner(null);
      setNote('');
      setRequestId(crypto.randomUUID());
    } catch (error) {
      toast.show(errorMessage(t, error), 'error');
      if (!(error instanceof ApiError && error.code === 'CASH_CHANGED')) return;
    }
    await refreshCash(queryClient);
  };

  return {
    counted,
    setCounted,
    fromOwner,
    setFromOwner,
    note,
    setNote,
    errors,
    differs: counted !== null && counted !== heldVnd,
    // As the api: no cash moved, none counted and none handed over leaves nothing to close.
    nothingToClose:
      period.payments.length === 0 &&
      period.deposits.length === 0 &&
      (counted ?? 0) === 0 &&
      (fromOwner ?? 0) === 0,
    onSubmit: (event: FormEvent<HTMLFormElement>) => void onSubmit(event),
    isSubmitting: mutation.isPending,
  };
}
