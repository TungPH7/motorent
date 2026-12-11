/** A whole number followed by s, m, h or d — the subset of `ms` strings the config accepts. */
export const DURATION_PATTERN = /^(\d+)([smhd])$/;

const UNIT_SECONDS: Record<string, number> = { s: 1, m: 60, h: 3600, d: 86_400 };

/** Seconds in a duration such as "15m". Throws on any other format. */
export function durationToSeconds(value: string): number {
  const match = DURATION_PATTERN.exec(value);
  const unit = match?.[2];
  if (!match || unit === undefined) {
    throw new Error(`Invalid duration "${value}": expected <number><s|m|h|d>.`);
  }
  return Number(match[1]) * (UNIT_SECONDS[unit] ?? 0);
}
