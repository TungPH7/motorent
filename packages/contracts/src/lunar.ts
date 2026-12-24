import type { IsoDate } from './dates.js';

/**
 * Vietnamese lunar calendar (Hồ Ngọc Đức's method, UTC+7).
 *
 * Everything works on Julian day numbers (whole days). A lunar month starts on the day the new moon
 * falls on, measured on the Vietnamese clock. The year has the 11th month as its anchor: it is the
 * month containing the winter solstice (sun longitude 270 degrees). A year with 13 new moons between
 * two such anchors has a leap month: the first month that holds no "major solar term".
 */

/** The Vietnamese time zone, in hours ahead of UTC. */
const TIME_ZONE = 7;
const MS_PER_DAY = 86_400_000;
/** Julian day number of 1970-01-01. */
const JD_OF_EPOCH = 2_440_588;
/** Julian day number the new moon count (k = 0) starts from: the new moon of January 1900. */
const JD_NEW_MOON_ZERO = 2_415_021;
const SYNODIC_MONTH = 29.530588853;
const DEG = Math.PI / 180;
/** A lunar year longer than this many days has a leap month (the threshold of the original method). */
const MAX_COMMON_YEAR_DAYS = 365;
/** The 11th lunar month holds the winter solstice: its sun longitude sector is at least this. */
const SOLSTICE_SECTOR = 9;
const SECTORS_PER_HALF_TURN = 6;
const MONTHS_PER_YEAR = 12;
const MAX_MONTHS_SCANNED = 14;
const MID_AUTUMN_MONTH = 8;
const FULL_MOON_DAY_OFFSET = 14;
/** The years the algorithm is meant for (and was checked against): inclusive bounds. */
export const LUNAR_MIN_YEAR = 1800;
export const LUNAR_MAX_YEAR = 2199;
const MONTH_ELEVEN = 11;

/** Julian day number of a Gregorian date. */
function julianDay(day: number, month: number, year: number): number {
  const a = Math.floor((14 - month) / 12);
  const y = year + 4800 - a;
  const m = month + 12 * a - 3;
  return (
    day +
    Math.floor((153 * m + 2) / 5) +
    365 * y +
    Math.floor(y / 4) -
    Math.floor(y / 100) +
    Math.floor(y / 400) -
    32045
  );
}

/** The `YYYY-MM-DD` of a Julian day number. */
function isoOfJulianDay(jd: number): IsoDate {
  return new Date((jd - JD_OF_EPOCH) * MS_PER_DAY).toISOString().slice(0, 10);
}

/** Julian day number of the k-th new moon after the one of January 1900, on the Vietnamese clock. */
function newMoonDay(k: number): number {
  const t = k / 1236.85;
  const t2 = t * t;
  const t3 = t2 * t;
  let jd = 2_415_020.75933 + 29.53058868 * k + 0.0001178 * t2 - 0.000000155 * t3;
  jd += 0.00033 * Math.sin((166.56 + 132.87 * t - 0.009173 * t2) * DEG);
  // Mean anomalies of the sun and the moon, and the moon's argument of latitude.
  const sun = 359.2242 + 29.10535608 * k - 0.0000333 * t2 - 0.00000347 * t3;
  const moon = 306.0253 + 385.81691806 * k + 0.0107306 * t2 + 0.00001236 * t3;
  const lat = 21.2964 + 390.67050646 * k - 0.0016528 * t2 - 0.00000239 * t3;
  // Periodic terms of the new moon time (Meeus), each a sine of an angle in degrees.
  const term = (coefficient: number, angle: number): number => coefficient * Math.sin(angle * DEG);
  const correction =
    term(0.1734 - 0.000393 * t, sun) +
    term(0.0021, 2 * sun) -
    term(0.4068, moon) +
    term(0.0161, 2 * moon) -
    term(0.0004, 3 * moon) +
    term(0.0104, 2 * lat) -
    term(0.0051, sun + moon) -
    term(0.0074, sun - moon) +
    term(0.0004, 2 * lat + sun) -
    term(0.0004, 2 * lat - sun) -
    term(0.0006, 2 * lat + moon) +
    term(0.001, 2 * lat - moon) +
    term(0.0005, 2 * moon + sun);
  // Difference between dynamical and universal time.
  const deltaT =
    t < -11
      ? 0.001 + 0.000839 * t + 0.0002261 * t2 - 0.00000845 * t3 - 0.000000081 * t * t3
      : -0.000278 + 0.000265 * t + 0.000262 * t2;
  return Math.floor(jd + correction - deltaT + 0.5 + TIME_ZONE / 24);
}

/** The sun's longitude at the start of a day, as a sector of 30 degrees (0 to 11). */
function sunSector(jd: number): number {
  const t = (jd - 2_451_545.5 - TIME_ZONE / 24) / 36525;
  const t2 = t * t;
  const anomaly = 357.5291 + 35999.0503 * t - 0.0001559 * t2 - 0.00000048 * t * t2;
  const meanLongitude = 280.46645 + 36000.76983 * t + 0.0003032 * t2;
  const equation =
    (1.9146 - 0.004817 * t - 0.000014 * t2) * Math.sin(DEG * anomaly) +
    (0.019993 - 0.000101 * t) * Math.sin(2 * DEG * anomaly) +
    0.00029 * Math.sin(3 * DEG * anomaly);
  let longitude = (meanLongitude + equation) * DEG;
  longitude -= 2 * Math.PI * Math.floor(longitude / (2 * Math.PI));
  return Math.floor((longitude / Math.PI) * SECTORS_PER_HALF_TURN);
}

/** Index of the new moon that starts the 11th lunar month of a Gregorian year. */
function monthElevenMoon(year: number): number {
  const offset = julianDay(31, 12, year) - JD_NEW_MOON_ZERO;
  const k = Math.floor(offset / SYNODIC_MONTH);
  return sunSector(newMoonDay(k)) >= SOLSTICE_SECTOR ? k - 1 : k;
}

/** How many months after the 11th month the leap month sits (the first one without a solar term). */
function leapMonthOffset(elevenMoon: number): number {
  let i = 1;
  let last = 0;
  let arc = sunSector(newMoonDay(elevenMoon + i));
  do {
    last = arc;
    i += 1;
    arc = sunSector(newMoonDay(elevenMoon + i));
  } while (arc !== last && i < MAX_MONTHS_SCANNED);
  return i - 1;
}

interface LunarMonth {
  /** 1 to 12. */
  number: number;
  leap: boolean;
  /** Julian day number of the first day (the new moon). */
  start: number;
}

/**
 * The months from the 11th month of the previous year up to, not including, the 11th month of
 * `year`: that is the lunar year whose months 1 to 10 fall in Gregorian `year`.
 */
function lunarMonthsOfYear(year: number): LunarMonth[] {
  if (!Number.isInteger(year) || year < LUNAR_MIN_YEAR || year > LUNAR_MAX_YEAR) {
    throw new RangeError(`Year ${year} is outside ${LUNAR_MIN_YEAR}-${LUNAR_MAX_YEAR}`);
  }
  const first = monthElevenMoon(year - 1);
  const firstStart = newMoonDay(first);
  const endStart = newMoonDay(monthElevenMoon(year));
  const hasLeap = endStart - firstStart > MAX_COMMON_YEAR_DAYS;
  const leapAt = hasLeap ? leapMonthOffset(first) : Number.POSITIVE_INFINITY;
  const months: LunarMonth[] = [];
  for (let i = 0; newMoonDay(first + i) < endStart; i += 1) {
    const shifted = i >= leapAt;
    let number = i + MONTH_ELEVEN - (shifted ? 1 : 0);
    if (number > MONTHS_PER_YEAR) number -= MONTHS_PER_YEAR;
    months.push({ number, leap: i === leapAt, start: newMoonDay(first + i) });
  }
  return months;
}

/** The solar date of the 1st day of the 1st lunar month (Tết) that falls in Gregorian `year`. */
export function vietnameseNewYear(year: number): IsoDate {
  const month = lunarMonthsOfYear(year).find((m) => m.number === 1 && !m.leap);
  if (!month) throw new Error(`No lunar new year found for ${year}`);
  return isoOfJulianDay(month.start);
}

/** The solar date of the 15th day of the 8th lunar month (Mid-Autumn) in Gregorian `year`. */
export function midAutumn(year: number): IsoDate {
  const month = lunarMonthsOfYear(year).find((m) => m.number === MID_AUTUMN_MONTH && !m.leap);
  if (!month) throw new Error(`No Mid-Autumn found for ${year}`);
  return isoOfJulianDay(month.start + FULL_MOON_DAY_OFFSET);
}
