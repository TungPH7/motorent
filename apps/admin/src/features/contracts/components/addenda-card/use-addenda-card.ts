import type { Contract, ContractExtension, VehicleSwap } from '@motorent/contracts/contracts';
import { useFormatter } from 'use-intl';
import { useDynamicTranslations } from '~/i18n/use-dynamic-translations';
import { SHORT_DATE_TIME } from '~/lib/format/date-time-formats';

export type Addendum =
  | { kind: 'EXTENSION'; at: string; extension: ContractExtension }
  | { kind: 'SWAP'; at: string; swap: VehicleSwap };

/** The addenda of a contract in the order they were written, and their words. */
export function useAddendaCard(contract: Contract) {
  const t = useDynamicTranslations();
  const format = useFormatter();
  const addenda: Addendum[] = [
    ...contract.extensions.map((extension): Addendum => ({
      kind: 'EXTENSION',
      at: extension.createdAt,
      extension,
    })),
    // A swap's own time may be earlier than an addendum written before it: order by the writing.
    ...contract.swaps.map((swap): Addendum => ({ kind: 'SWAP', at: swap.createdAt, swap })),
  ].sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
  return {
    addenda,
    at: (iso: string) => format.dateTime(new Date(iso), SHORT_DATE_TIME),
    fuel: (percent: number) => t(`contracts.fuelLevels.${percent}`),
  };
}
