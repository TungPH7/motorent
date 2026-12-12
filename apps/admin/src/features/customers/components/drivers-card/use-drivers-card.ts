import type { CustomerDetail } from '@motorent/contracts/customers';
import { useState } from 'react';
import { useFormatter } from 'use-intl';
import { newDriver, type DriverDraft } from '~/components/rental/driver-form/use-driver-form';

/** The drivers of a customer, and the one being added or corrected (one at a time). */
export function useDriversCard(customer: CustomerDetail) {
  const format = useFormatter();
  const [draft, setDraft] = useState<DriverDraft | null>(null);
  const hasSelf = customer.drivers.some((driver) => driver.fullName === customer.fullName);
  return {
    draft,
    canAddSelf: !hasSelf,
    addDriver: () => setDraft({ mode: 'create', values: newDriver() }),
    addSelf: () => setDraft({ mode: 'create', values: newDriver(customer.fullName) }),
    edit: (driverId: string) => {
      const driver = customer.drivers.find((item) => item.id === driverId);
      if (driver) setDraft({ mode: 'edit', driver });
    },
    close: () => setDraft(null),
    /** A licence date is a calendar day: shown as such, never shifted by a time zone. */
    formatDay: (day: string) =>
      format.dateTime(new Date(`${day}T00:00:00.000Z`), { dateStyle: 'medium', timeZone: 'UTC' }),
  };
}
