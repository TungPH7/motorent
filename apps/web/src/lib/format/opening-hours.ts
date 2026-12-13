import { WEEKDAYS, type OpeningHours } from '@motorent/contracts/settings';
import { localeSettings, type Locale } from '~/config/i18n';

/** A Monday: the reference week the weekday names are read from (UTC, so no zone shifts it). */
const REFERENCE_MONDAY_UTC = Date.UTC(2024, 0, 1);
const DAY_MS = 24 * 60 * 60 * 1000;

/** "07:30" as an instant on the reference Monday, read back in UTC. */
function timeOf(value: string): Date {
  const [hours = 0, minutes = 0] = value.split(':').map(Number);
  return new Date(Date.UTC(2024, 0, 1, hours, minutes));
}

/**
 * The week's hours in the page's language: each day's name and its opening span, written the way
 * the language writes time ranges (Intl), or the "closed" word. Shop times are local Da Nang times
 * kept as text, so they are formatted as they are, never converted.
 */
export function formatOpeningHours(
  hours: OpeningHours,
  locale: Locale,
  closedLabel: string,
): { day: string; text: string }[] {
  const tag = localeSettings[locale].languageTag;
  const weekday = new Intl.DateTimeFormat(tag, { weekday: 'long', timeZone: 'UTC' });
  const time = new Intl.DateTimeFormat(tag, {
    hour: 'numeric',
    minute: '2-digit',
    timeZone: 'UTC',
  });
  return hours.map((entry) => ({
    day: weekday.format(new Date(REFERENCE_MONDAY_UTC + WEEKDAYS.indexOf(entry.day) * DAY_MS)),
    text: entry.closed
      ? closedLabel
      : time.formatRange(timeOf(entry.opensAt), timeOf(entry.closesAt)),
  }));
}
