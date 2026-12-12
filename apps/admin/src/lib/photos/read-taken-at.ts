import { z } from 'zod';
import { fromShopInput } from '~/lib/time/shop-time';

/** "2026:12:20 09:15:00", as cameras write DateTimeOriginal. */
const EXIF_DATE_TIME = /^(\d{4}):(\d{2}):(\d{2}) (\d{2}):(\d{2}):(\d{2})$/;
const MS_PER_SECOND = 1_000;

const captureTagsSchema = z.object({
  DateTimeOriginal: z.string(),
  /** "+07:00"; older cameras leave it out. */
  OffsetTimeOriginal: z.string().optional(),
});

/**
 * When the photo was taken, from its EXIF (ISO, UTC), or null when it has none. A time without an
 * offset is read on the shop's clock: the photo was taken in Da Nang. exifr loads only when a
 * photo is taken, so it stays out of the main bundle.
 */
export async function readTakenAt(file: Blob): Promise<string | null> {
  try {
    const { default: exifr } = await import('exifr');
    const raw: unknown = await exifr.parse(await file.arrayBuffer(), {
      pick: ['DateTimeOriginal', 'OffsetTimeOriginal'],
      reviveValues: false,
    });
    const tags = captureTagsSchema.safeParse(raw);
    if (!tags.success) return null;
    const match = EXIF_DATE_TIME.exec(tags.data.DateTimeOriginal.trim());
    if (!match) return null;
    const [, year, month, day, hour, minute, second] = match;
    const offset = tags.data.OffsetTimeOriginal?.trim();
    if (offset !== undefined && offset !== '') {
      const moment = Date.parse(`${year}-${month}-${day}T${hour}:${minute}:${second}${offset}`);
      return Number.isNaN(moment) ? null : new Date(moment).toISOString();
    }
    const onShopClock = fromShopInput(`${year}-${month}-${day}T${hour}:${minute}`);
    if (onShopClock === null) return null;
    return new Date(Date.parse(onShopClock) + Number(second) * MS_PER_SECOND).toISOString();
  } catch {
    // Not a photo exifr can read: the capture time is unknown.
    return null;
  }
}
