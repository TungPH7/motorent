import { WEEKDAYS } from '@motorent/contracts/settings';
import { describe, expect, it } from 'vitest';
import { formatOpeningHours } from './opening-hours';

const HOURS = WEEKDAYS.map((day) => ({
  day,
  closed: day === 'SUN',
  opensAt: '07:30',
  closesAt: '21:00',
}));

/** Intl writes thin and narrow no-break spaces; the test reads them as plain spaces. */
const plain = (rows: { day: string; text: string }[]) =>
  rows.map((row) => ({ day: row.day, text: row.text.replace(/[\u2009\u202f\u00a0]/g, ' ') }));

describe('formatOpeningHours', () => {
  it("shows the opening hours in the page's language, closed days in words", () => {
    const en = plain(formatOpeningHours(HOURS, 'en', 'Closed'));
    expect(en[0]).toEqual({ day: 'Monday', text: '7:30 AM – 9:00 PM' });
    expect(en[6]).toEqual({ day: 'Sunday', text: 'Closed' });
    const vi = formatOpeningHours(HOURS, 'vi', 'Nghỉ');
    expect(vi[0]).toEqual({ day: 'Thứ Hai', text: '07:30–21:00' });
    expect(vi[6]?.text).toBe('Nghỉ');
    expect(formatOpeningHours(HOURS, 'ja', '定休日')[0]?.day).toBe('月曜日');
  });
});
