import type { CustomerDetail } from '@motorent/contracts/customers';
import { useEffect, useRef, useState } from 'react';
import { newDriver, type DriverDraft } from '~/components/rental/driver-form/use-driver-form';

/**
 * The riders of the contract, picked among the guest's. A guest with a single rider has them
 * picked; a rider added here is picked as soon as it is saved.
 */
export function useDriversPicker(
  customer: CustomerDetail,
  value: readonly string[],
  onChange: (ids: string[]) => void,
) {
  const known = useRef<ReadonlySet<string> | null>(null);
  const [draft, setDraft] = useState<DriverDraft | null>(null);
  useEffect(() => {
    const ids = customer.drivers.map((driver) => driver.id);
    const before = known.current;
    known.current = new Set(ids);
    if (before === null) {
      if (value.length === 0 && ids.length === 1) onChange(ids);
      return;
    }
    const added = ids.filter((id) => !before.has(id));
    if (added.length > 0) onChange([...value, ...added]);
  }, [customer.drivers, value, onChange]);

  const hasSelf = customer.drivers.some((driver) => driver.fullName === customer.fullName);
  return {
    draft,
    canAddSelf: !hasSelf,
    addDriver: () => setDraft({ mode: 'create', values: newDriver() }),
    addSelf: () => setDraft({ mode: 'create', values: newDriver(customer.fullName) }),
    close: () => setDraft(null),
    toggle: (id: string) =>
      onChange(value.includes(id) ? value.filter((item) => item !== id) : [...value, id]),
  };
}
