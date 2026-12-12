/** A `YYYY-MM-DD` day as the Date Prisma stores in a `@db.Date` column (UTC midnight). */
export function fromCalendarDate(value: string): Date {
  return new Date(`${value}T00:00:00.000Z`);
}

export function toCalendarDate(value: Date): string {
  return value.toISOString().slice(0, 10);
}
