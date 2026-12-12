import { WEEKDAYS, type OpeningHours } from '@motorent/contracts/settings';

/** Hours offered in the form until the owner saves the shop's own. */
export const DEFAULT_OPENS_AT = '08:00';
export const DEFAULT_CLOSES_AT = '20:00';

export function defaultOpeningHours(): OpeningHours {
  return WEEKDAYS.map((day) => ({
    day,
    closed: false,
    opensAt: DEFAULT_OPENS_AT,
    closesAt: DEFAULT_CLOSES_AT,
  }));
}
