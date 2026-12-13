import type { Contract } from '@motorent/contracts/contracts';
import { useQuery } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { useFormatter } from 'use-intl';
import { useDynamicTranslations } from '~/i18n/use-dynamic-translations';
import { countryName } from '~/lib/format/country-name';
import { SHORT_DATE_TIME } from '~/lib/format/date-time-formats';
import { errorMessage } from '~/lib/http/error-message';
import { lookupApi } from '../../api/lookup-api';

/** A fine names a plate and a moment: look up who had the bike then (§6.3.4). */
export function useFineLookupPage() {
  const t = useDynamicTranslations();
  const format = useFormatter();
  const [plate, setPlate] = useState('');
  const [at, setAt] = useState<string | null>(null);
  const [asked, setAsked] = useState<{ plate: string; at: string } | null>(null);
  const [errors, setErrors] = useState<{ plate?: string; at?: string }>({});
  const query = useQuery({
    queryKey: ['lookup', 'fine', asked],
    queryFn: () => lookupApi.fine(asked?.plate ?? '', asked?.at ?? ''),
    enabled: asked !== null,
  });
  return {
    plate,
    setPlate,
    at,
    setAt,
    errors,
    onSubmit: (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      const next = {
        ...(plate.trim() === '' ? { plate: t('validation.required') } : {}),
        ...(at === null ? { at: t('validation.required') } : {}),
      };
      setErrors(next);
      if (plate.trim() !== '' && at !== null) setAsked({ plate: plate.trim(), at });
    },
    answer: query.data,
    isSearching: query.isFetching,
    errorText: query.isError ? errorMessage(t, query.error) : null,
    when: (iso: string) => format.dateTime(new Date(iso), SHORT_DATE_TIME),
    /** Country, document and phone: what a fine notice asks of the rider. */
    guestText: ({ customer }: Contract) =>
      t('lookup.guest', {
        country:
          customer.nationality === null ? t('lookup.noCountry') : countryName(customer.nationality),
        documentType:
          customer.documentType === null
            ? t('lookup.document')
            : t(`customers.documentTypes.${customer.documentType}`),
        document: customer.documentNumber ?? t('lookup.noDocument'),
        phone: customer.phone,
      }),
    ridersText: ({ drivers }: Contract) =>
      t('lookup.riders', { names: format.list(drivers.map((driver) => driver.fullName)) }),
  };
}
